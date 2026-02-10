import { upsertMemberCoverageService } from "../../../../services/local/member/memberCoverage/upsertMemberCoverageService.js";
import { formatDatetime } from "../../../producers/utils/helpers/helpers.js";
import { workerPool } from "../../../../../db/pools.js";

/**
 * Job: Insert / Update Member Coverage in Local DB
 */
export async function upsertMemberCoverageToLocal(jobData) {
  try {
    if (!jobData) {
      throw new Error("No job data provided for member coverage upsert");
    }

    if (!jobData.member_code) {
      throw new Error("Missing required field: member_code");
    }

    // 🔑 Resolve member_id from member_code
    const memberResult = await workerPool.query(
      `SELECT id FROM members WHERE member_code = $1`,
      [jobData.member_code]
    );

    if (!memberResult.rowCount) {
      throw new Error(
        `Member not found for member_code ${jobData.member_code}`
      );
    }

    const member_id = memberResult.rows[0].id;

    // Data Cleaning & Formatting
    let cleanedData;
    try {
      cleanedData = {
        // Identifiers
        coverage_code: jobData.coverage_code || null,
        member_id,
        member_code: jobData.member_code,

        // Coverage details
        package_name: jobData.package_name,
        package_category: jobData.package_category,
        contribution_frequency: jobData.contribution_frequency,
        expected_contribution: Number(jobData.expected_contribution) || 0,

        coverage_limit: Number(jobData.coverage_limit) || 0,
        coverage_used: Number(jobData.coverage_used) || 0,
        coverage_balance:
          jobData.coverage_balance !== undefined
            ? Number(jobData.coverage_balance)
            : Number(jobData.coverage_limit || 0) -
              Number(jobData.coverage_used || 0),

        period_month: jobData.period_month,

        total_contribution_this_period:
          Number(jobData.total_contribution_this_period) || 0,

        last_contribution_date: jobData.last_contribution_date
          ? formatDatetime(jobData.last_contribution_date)
          : null,

        grace_period_days: Number(jobData.grace_period_days) || 0,
        status: jobData.status || "ACTIVE",

        updated_via: jobData.updated_via || "ERP",
        source: jobData.source || "ERP",
        created_at: jobData.created_at
          ? formatDatetime(jobData.created_at)
          : null
      };

      console.log(cleanedData);

      // Critical validation
      if (!cleanedData.package_name || !cleanedData.period_month) {
        throw new Error("Missing required coverage fields");
      }

    } catch (formatError) {
      console.error(
        `[Data Transformation Error] Coverage for Member ${jobData.member_code}:`,
        formatError.message
      );
      throw new Error(`Coverage data formatting failed: ${formatError.message}`);
    }

    // Call service
    const result = await upsertMemberCoverageService(cleanedData);

    if (!result || !result.success) {
      const reason = result?.message || "Unknown service error";
      throw new Error(`UPSERT_COVERAGE failed: ${reason}`);
    }

    return result;

  } catch (error) {
    console.error(
      `[Job Error] UPSERT_COVERAGE failed for ${jobData?.member_code || "UNKNOWN"}:`,
      error.message
    );

    // Let Bull retry
    throw error;
  }
}
