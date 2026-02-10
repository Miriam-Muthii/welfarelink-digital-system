import bcrypt from "bcrypt";
import { ussdPool } from "../../../../../db/pools.js";

export async function checkMatchingPin(payload, session) {
  try {
    const collected = session.collected || {};
    const pin1 = collected.pin1?.label; // raw PIN from user input
    const pin2 = collected.pin2?.label;
    const memberId = collected.member?.id;

    // Step 1: Validate PINs
    if (!pin1 || !pin2 || pin1 !== pin2) {
      return { nextNode: "existing_services.pin_mismatch_error" };
    }

    // Step 2: Hash the PIN
    const hash = await bcrypt.hash(pin1, 10);

    // Step 3: Save to DB
    await ussdPool.query(
      `
      INSERT INTO member_pins (member_id, pin_hash, pin_set)
      VALUES ($1, $2, TRUE)
      ON CONFLICT (member_id) DO UPDATE
        SET pin_hash = EXCLUDED.pin_hash,
            pin_set = TRUE,
            pin_attempts = 0,
            pin_locked_until = NULL,
            last_used_at = NOW()
      `,
      [memberId, hash]
    );

    // Step 4: Clean session
    session.memberId = memberId;
    delete collected.pin1;
    delete collected.pin2;
    delete session.memberIdForPin;

    // Step 5: Return next node
    return { nextNode: "existing_services.existing_services_menu" };

  } catch (err) {
    console.error("Error in checkMatchingPin:", err);
    // Return a user-friendly fallback node
    return {
      nextNode: "existing_services.pin_error_fallback",
      error: err.message
    };
  }
}
