import { ApiError } from "../../../../../utils/apiErrorHandler.js";
import { erpToLocalUpdatesQueue } from "../../../../../../WelfareLink-worker/src/queues/erpToLocalUpdates.queue.js";
/**
 * Queue a Member Coverage payload for processing by worker
 * @param {Object} coverage
 * @returns {Object} success + job info
 */
export async function addMemberCoverage(coverage) {
  try {
    const {
      coverage_code,       // optional, for UPSERT
      member_code,         // required
      package_name,
      package_category,
      contribution_frequency,
      expected_contribution,
      coverage_limit,
      coverage_used,
      coverage_balance,
      period_month,
      total_contribution_this_period,
      last_contribution_date,
      grace_period_days,
      status,
      updated_via,
      created_at
    } = coverage || {};

    // Validation
    if (!member_code || !package_name || !package_category || !contribution_frequency || !expected_contribution || !coverage_limit || !coverage_balance || !period_month || !grace_period_days) {
      throw new ApiError(400, "Invalid Coverage Payload. Required fields: member_code, package_name, package_category, contribution_frequency, expected_contribution, coverage_limit, coverage_balance, period_month, grace_period_days");
    }

    if (updated_via && !['USSD','ERP','ADMIN'].includes(updated_via)) {
      throw new ApiError(400, "Invalid updated_via value");
    }

    if (status && !['ACTIVE','INACTIVE','SUSPENDED','EXHAUSTED'].includes(status)) {
      throw new ApiError(400, "Invalid status value");
    }

    // Queue job
    const job = await erpToLocalUpdatesQueue.add("erpToLocalUpdates", {
      entity: "AddMemberCoverage",
      update_type: "UPSERT_COVERAGE",

      // Identifiers
      coverage_code,       // if undefined, worker treats as INSERT
      member_code,

      // Coverage data
      package_name,
      package_category,
      contribution_frequency,
      expected_contribution,
      coverage_limit,
      coverage_used: coverage_used ?? 0,
      coverage_balance,
      period_month,
      total_contribution_this_period: total_contribution_this_period ?? 0,
      last_contribution_date,
      grace_period_days,
      status: status || 'ACTIVE',
      updated_via: updated_via || 'ERP',
      created_at: created_at || new Date().toISOString(),
      source: updated_via || 'ERP'
    });

    console.log(`[Queue Producer] Job ${job.id} queued for Coverage (${package_name}) of Member ${member_code}`);

    return { success: true, job };

  } catch (error) {
    console.error(`[Queue Producer Error] Failed to queue Coverage for Member ${coverage?.member_code}:`, error.message);

    if (!error.statusCode) {
      throw new ApiError(500, `Queueing Failed: ${error.message}`);
    } else {
      throw error;
    }
  }
}
