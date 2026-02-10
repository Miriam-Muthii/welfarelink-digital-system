import { workerPool } from "../../../db/pools.js";

/**
 * Confirms a payment based on Daraja result
 * @param {Object} payload - { checkoutRequestId, resultCode, resultDesc, phone, mpesaReference }
 * @param {string} source - "CALLBACK" or "QUERY"
 */
export async function updatePayment(payload, source = "QUERY") {
  const { checkoutRequestId, resultCode, resultDesc, phone, mpesaReference } = payload;

  if (!checkoutRequestId || !resultCode) {
    throw new Error("Missing required fields in payment payload");
  }

  try {
    // Fetch payment first
    const { rows } = await workerPool.query(
      `SELECT id, registration_id, phone FROM payments WHERE checkout_request_id=$1`,
      [checkoutRequestId]
    );

    if (!rows.length) {
      console.warn(`No payment found for checkoutRequestId ${checkoutRequestId}`);
      return null;
    }

    const payment = rows[0];
    const paymentStatus = resultCode === "0" ? "PAID" : "FAILED";

    // Update payment locally
    await workerPool.query(
      `UPDATE payments
       SET status=$1,
           mpesa_reference=$2,
           failure_desc=$3,
           updated_at=NOW(),
           source=$4
       WHERE id=$5`,
      [paymentStatus, mpesaReference || null, resultDesc || null, source, payment.id]
    );

    // Update registration locally using registration_id
    if (payment.registration_id) {
      await workerPool.query(
        `UPDATE registrations
         SET payment_status=$1,
             updated_at=NOW()
         WHERE id=$2`,
        [paymentStatus, payment.registration_id]
      );
    }
    return {
      status: paymentStatus,
      checkoutRequestId,
      registration_id: payment.registration_id,
      phone: payment.phone,
    };

  } catch (err) {
    console.error("Error confirming payment:", err);
    throw err;
  }
}
