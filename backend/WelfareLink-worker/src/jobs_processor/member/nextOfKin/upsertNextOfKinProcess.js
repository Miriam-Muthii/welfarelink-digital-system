import { upsertNextOfKinService } from "../../../../services/local/member/nextOfKin/upsertNextOfKinService.js";
import { workerPool } from "../../../../../db/pools.js";
import { formatDatetime } from "../../../producers/utils/helpers/helpers.js";
import { normalizePhone } from "../../../../../WelfareLink-middleware/services/ussd/utils/validators/inputValidators.js";

/**
 * Job: Insert / Update Member Next of Kin in Local DB
 */
export async function upsertNextOfKinLocal(jobData) {
  try {
    if (!jobData) {
      throw new Error("No job data provided for next of kin upsert");
    }

    // Clean & validate input
    let cleanedData;
    try {
      cleanedData = {
        kin_code: jobData.kin_code,
        member_code: jobData.member_code,

        full_name: jobData.full_name,
        phone: jobData.phone ? normalizePhone(jobData.phone) : null,
        national_id: jobData.national_id || null,

        updated_via: jobData.updated_via || "ERP",
        source: jobData.source || "ERP",
        created_at: jobData.created_at
          ? formatDatetime(jobData.created_at)
          : null
      };

      if (!cleanedData.kin_code) {
        throw new Error("Missing critical field: kin_code");
      }

      if (!cleanedData.member_code) {
        throw new Error("Missing critical field: member_code");
      }

      if (!cleanedData.full_name) {
        throw new Error("Missing critical field: full_name");
      }

    } catch (formatError) {
      console.error(
        `[Data Transformation Error] NextOfKin ${jobData?.kin_code || "UNKNOWN"}:`,
        formatError.message
      );
      throw formatError;
    }

    // Resolve member_id from local DB
    const memberResult = await workerPool.query(
      `SELECT id FROM members WHERE member_code = $1`,
      [cleanedData.member_code]
    );

    if (!memberResult.rowCount) {
      throw new Error(
        `Member not found for member_code=${cleanedData.member_code}`
      );
    }

    cleanedData.member_id = memberResult.rows[0].id;

    // Call service with fully resolved data
    const result = await upsertNextOfKinService(cleanedData);

    if (!result || !result.success) {
      throw new Error(result?.message || "Internal Service Error");
    }

    return result;

  } catch (error) {
    console.error(
      `[Job Error] upsertNextOfKinLocal failed for NOK ${jobData?.kin_code || "UNKNOWN"} ` +
      `(member ${jobData?.member_code || "UNKNOWN"}):`,
      error.message
    );

    throw error; // allow retry
  }
}
