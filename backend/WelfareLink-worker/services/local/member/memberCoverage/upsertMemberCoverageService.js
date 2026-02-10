import { workerPool } from "../../../../../db/pools.js";
import { formatDatetime } from "../../../../src/producers/utils/helpers/helpers.js";

/**
 * Service: Insert or update member coverage in local DB
 * Handles both member_id and member_code
 */
export async function upsertMemberCoverageService(coverage) {
  const {
    coverage_code,
    member_id,       // Job processor should pass this
    member_code,     // Required for FK + logging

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
  } = coverage;

  if (!coverage_code || !member_id || !member_code) {
    throw new Error(
      "Missing required identifiers: coverage_code, member_id, and member_code are required"
    );
  }

  const query = `
    INSERT INTO member_coverage (
      coverage_code,
      member_id,
      member_code,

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

      created_at,
      updated_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW())
    ON CONFLICT (coverage_code)
    DO UPDATE SET
      member_id   = EXCLUDED.member_id,
      member_code = EXCLUDED.member_code,
      package_name = EXCLUDED.package_name,
      package_category = EXCLUDED.package_category,
      contribution_frequency = EXCLUDED.contribution_frequency,
      expected_contribution = EXCLUDED.expected_contribution,
      coverage_limit = EXCLUDED.coverage_limit,
      coverage_used = EXCLUDED.coverage_used,
      coverage_balance = EXCLUDED.coverage_balance,
      period_month = EXCLUDED.period_month,
      total_contribution_this_period = EXCLUDED.total_contribution_this_period,
      last_contribution_date = EXCLUDED.last_contribution_date,
      grace_period_days = EXCLUDED.grace_period_days,
      status = EXCLUDED.status,
      updated_via = EXCLUDED.updated_via,
      updated_at = NOW()
    WHERE
      (
        member_coverage.member_id,
        member_coverage.member_code,
        member_coverage.package_name,
        member_coverage.package_category,
        member_coverage.contribution_frequency,
        member_coverage.expected_contribution,
        member_coverage.coverage_limit,
        member_coverage.coverage_used,
        member_coverage.coverage_balance,
        member_coverage.period_month,
        member_coverage.total_contribution_this_period,
        member_coverage.last_contribution_date,
        member_coverage.grace_period_days,
        member_coverage.status,
        member_coverage.updated_via
      )
      IS DISTINCT FROM
      (
        EXCLUDED.member_id,
        EXCLUDED.member_code,
        EXCLUDED.package_name,
        EXCLUDED.package_category,
        EXCLUDED.contribution_frequency,
        EXCLUDED.expected_contribution,
        EXCLUDED.coverage_limit,
        EXCLUDED.coverage_used,
        EXCLUDED.coverage_balance,
        EXCLUDED.period_month,
        EXCLUDED.total_contribution_this_period,
        EXCLUDED.last_contribution_date,
        EXCLUDED.grace_period_days,
        EXCLUDED.status,
        EXCLUDED.updated_via
      );
  `;

  try {
    console.log(
      `Synchronizing coverage ${coverage_code} for member ${member_code} (ID: ${member_id}) | period ${period_month}`
    );

    const result = await workerPool.query(query, [
      coverage_code,
      member_id,
      member_code,

      package_name,
      package_category,
      contribution_frequency,
      expected_contribution || 0,

      coverage_limit || 0,
      coverage_used || 0,
      coverage_balance !== undefined
        ? coverage_balance
        : (coverage_limit || 0) - (coverage_used || 0),

      formatDatetime(period_month, "YYYY-MM-01"),
      total_contribution_this_period || 0,
      last_contribution_date ? formatDatetime(last_contribution_date) : null,

      grace_period_days || 0,
      status || "ACTIVE",
      updated_via || "ERP",
      created_at ? formatDatetime(created_at) : null
    ]);

    if (result.rowCount === 0) {
      throw new Error(
        `Coverage insert/update affected 0 rows — check coverage_code ${coverage_code}`
      );
    }

    return { success: true, rows: result.rowCount };

  } catch (error) {
    console.error(`Database Error in upsertMemberCoverageService:`, {
      message: error.message,
      code: error.code,
      detail: error.detail,
      coverage_code,
      member_code,
      member_id,
      period_month
    });

    throw new Error(
      `Failed to insert/update coverage ${coverage_code} for member ${member_code}: ${error.message}`
    );
  }
}
