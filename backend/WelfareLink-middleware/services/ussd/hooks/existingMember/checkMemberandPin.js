import { ussdPool } from "../../../../../db/pools.js";
import { normalizePhone } from "../../utils/validators/inputValidators.js";

// Check if member exists and PIN status
export async function checkMemberExistsAndPin(payload, session) {
  const { msisdn } = session;
  const phone = normalizePhone(msisdn);

  try {
    // Check if member exists
    const memberRes = await ussdPool.query(
      `SELECT id, full_name FROM members WHERE phone = $1`,
      [phone]
    );

    if (memberRes.rowCount === 0) {
      return { nextNode: "existing_services.exit_member_not_found" };
    }

    const member = memberRes.rows[0];

    // Check if PIN exists
    const pinRes = await ussdPool.query(
      `SELECT id, pin_set FROM member_pins WHERE member_id = $1`,
      [member.id]
    );

    if (pinRes.rowCount === 0 || !pinRes.rows[0].pin_set) {
      // No PIN set, prompt user to create one
      // Store member_id in session for later use
      session.collected.member = {id: member.id};

      return { nextNode: "existing_services.pin_set_step1" };
    }

    // PIN exists → go to existing services menu
    session.collected.member = {id: member.id};
    return { nextNode: "existing_services.existing_services_menu" };
  } catch (err) {
    console.error("Error checking member/PIN:", err);
    return {
      success: false,
      code: 500,
      message: "Error accessing member services. Please try again later.",
      error: err.message
    }
  }
}
