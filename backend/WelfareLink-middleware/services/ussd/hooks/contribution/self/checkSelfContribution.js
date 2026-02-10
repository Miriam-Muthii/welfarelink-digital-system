import { workerPool } from "../../../../../../db/pools.js";
import { getCurrentPeriodMonth } from "../../../ussdEngine/helpers/engineHelpers.js";

/**
 * Check Self Contribution Info
 */
export async function checkSelfContributionInfo(payload, session) {
  try {
    // Initialize collected
    const collected = session.collected || {};

    const member_id = collected.member?.id;

    if (!member_id) {
      console.warn("No member_id in session");
      return { nextNode: "payments.payment_self_not_found"};
    }

    // Get current period coverage for member
    const periodMonth = getCurrentPeriodMonth();

    const query = `
      SELECT
        member_code AS member_code,
        contribution_frequency,
        expected_contribution,
        total_contribution_this_period,
        coverage_balance,
        package_name
      FROM member_coverage
      WHERE member_id = $1
        AND period_month = $2
        AND status = 'ACTIVE'
      LIMIT 1
    `;

    const result = await workerPool.query(query, [member_id, periodMonth]);

    if (result.rowCount === 0) {
      console.warn(`No active coverage found for member_id=${member_id}`);
      return { nextNode: "payments.payment_self_not_found"};
    }

    const coverage = result.rows[0];

    // Calculate due amount
    const due_amount =
      Number(coverage.expected_contribution || 0) -
      Number(coverage.total_contribution_this_period || 0);

    // Store member info in session
    collected.member = {
      ...(collected.member || {}),
      member_code: coverage.member_code,
      package_name: coverage.package_name,
      due_amount,
      contribution_frequency: coverage.contribution_frequency
    };
    session.collected = collected;

    // Decide which screen to show
    if (due_amount <= 0) {
      // Already fully paid
      return {
        nextNode: "payments.payment_already_paid"
      };
    }

    // Show payment entry screen
    return {
        nextNode: "payments.payment_self_enter_amount"};

  } catch (error) {
    console.error(`[Hook Error] checkSelfContributionInfo:`, error.message);
    return { nextNode: "payments.payment_self_not_found"};
  }
}
