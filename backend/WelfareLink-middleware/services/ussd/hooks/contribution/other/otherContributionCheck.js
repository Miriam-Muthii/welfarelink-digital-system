import { workerPool } from "../../../../../../db/pools.js";
import { getCurrentPeriodMonth } from "../../../ussdEngine/helpers/engineHelpers.js";
import { normalizePhone } from "../../../utils/validators/inputValidators.js";
/**
 * Check Contribution Info (Pay for Another Member)
 * Resolves member via members.phone → member_coverage.member_id
 */
export async function otherContributionInfo(payload, session) {
  try {
    const collected = session.collected || {};

    const otherPhone = collected.otherPhone?.label;
    if (!otherPhone) {
      console.warn("No otherPhone found in session");
      return { nextNode: "payments.payment_other_not_found" };
    }

    const phone = normalizePhone(otherPhone);

    const periodMonth = getCurrentPeriodMonth();

    const query = `
      SELECT
        mc.member_id,
        mc.member_code,
        mc.package_name,
        mc.contribution_frequency,
        mc.expected_contribution,
        mc.total_contribution_this_period,
        mc.coverage_balance
      FROM member_coverage mc
      INNER JOIN members m ON m.id = mc.member_id
      WHERE m.phone = $1
        AND mc.period_month = $2
        AND mc.status = 'ACTIVE'
      LIMIT 1
    `;

    const result = await workerPool.query(query, [
        phone,
        periodMonth
    ]);

    if (result.rowCount === 0) {
      console.warn(`No active coverage found for phone=${phone}`);
      return { nextNode: "payments.payment_other_not_found" };
    }

    const coverage = result.rows[0];

    const due_amount =
      Number(coverage.expected_contribution || 0) -
      Number(coverage.total_contribution_this_period || 0);

    // Safely merge into session
    collected.member = {
      ...(collected.member || {}),
      id: coverage.member_id,
      member_code: coverage.member_code,
      package_name: coverage.package_name,
      due_amount,
      contribution_frequency: coverage.contribution_frequency
    };

    session.collected = collected;

    // Fully paid show completed screen
    if (due_amount <= 0) {
      return {
        nextNode: "payments.payment_already_paid"
      };
    }

    // Needs payment
    return {
      nextNode: "payments.payment_other_enter_amount"
    };

  } catch (error) {
    console.error(
      `[Hook Error] checkSelfContributionInfo (other member):`,
      error.message
    );
    return { nextNode: "payments.payment_other_not_found" };
  }
}
