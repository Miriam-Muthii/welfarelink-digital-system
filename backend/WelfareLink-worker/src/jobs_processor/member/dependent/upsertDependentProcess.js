import { upsertDependentService } from "../../../../services/local/member/dependent/upsertDependentService.js";
import { workerPool } from "../../../../../db/pools.js";
import { formatDatetime } from "../../../producers/utils/helpers/helpers.js";

/**
 * Job: Insert / Update Member Dependent in Local DB
 * Resolves member_id from member_code before upsert
 */
export async function upsertDependentToLocal(jobData) {
  try {
    if (!jobData) {
      throw new Error("No job data provided for dependent upsert");
    }

    // Resolve member_id from member_code
    const memberCode = jobData.member_code;
    if (!memberCode) {
      throw new Error("Missing critical field: member_code");
    }

    const memberResult = await workerPool.query(
      `SELECT id FROM members WHERE member_code = $1`,
      [memberCode]
    );

    if (memberResult.rowCount === 0) {
      throw new Error(`Member not found for member_code=${memberCode}`);
    }

    const member_id = memberResult.rows[0].id;

    // Clean & format data
    const cleanedData = {
      dependent_code: jobData.dependent_code || null, // null → INSERT
      member_id,             // resolved from member_code
      member_code: memberCode,           // keep for logging & FK

      full_name: jobData.full_name,
      relationship: jobData.relationship,
      dob: jobData.dob ? formatDatetime(jobData.dob) : null,
      national_id: jobData.national_id || null,
      gender: jobData.gender || null,

      is_active: jobData.is_active ?? true,
      source: jobData.source || "ERP",
      updated_via: jobData.updated_via || "ERP",
      created_at: jobData.created_at ? formatDatetime(jobData.created_at) : null
    };

    // Critical validations
    if (!cleanedData.full_name || !cleanedData.relationship) {
      throw new Error("Missing critical fields: full_name or relationship");
    }

    // Call service to UPSERT dependent
    const result = await upsertDependentService(cleanedData);

    if (!result || !result.success) {
      const reason = result?.message || "Internal Service Error";
      throw new Error(`Upserting Dependent Locally Failed: ${reason}`);
    }

    return result;

  } catch (error) {
    console.error(
      `[Job Error] upsertDependentLocal failed for member ${jobData?.member_code || "Unknown"} / dependent ${jobData?.dependent_code || "NEW"}:`,
      error.message
    );
    throw error; // Rethrow so BullMQ retries
  }
}
