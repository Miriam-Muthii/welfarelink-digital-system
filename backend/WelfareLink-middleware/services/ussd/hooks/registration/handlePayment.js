import { payment } from "../payment/paymentHook.js";
import { ussdPool } from "../../../../../db/pools.js";

export async function handlePayment(registrationId, paymentPayload, registrationPhone) {

  const parsedPayload = JSON.parse(paymentPayload);

  const client = await ussdPool.connect();

  try {
    await client.query("BEGIN");

    // Prevent duplicate pending payments
    const existing = await client.query(
      `
      SELECT id
      FROM payments
      WHERE registration_id = $1
        AND status = 'PENDING'
        AND created_at > now() - interval '2 minutes'
      LIMIT 1
      `,
      [registrationId]
    );

    if (existing.rowCount > 0) {
      await client.query("ROLLBACK");
      return {
        success: false,
        message: "Payment already pending for this registration"
      };
    }

    // Create payment FIRST without CheckoutRequestID
    const paymentInsert = await client.query(
      `
      INSERT INTO payments
        (payment_type, registration_id, phone, amount, status)
      VALUES
        ($1, $2, $3, $4, 'PENDING')
      RETURNING id
      `,
      [
        parsedPayload.paymentType,
        registrationId,
        registrationPhone,
        parsedPayload.amount
      ]
    );

    const paymentId = paymentInsert.rows[0].id;

    await client.query("COMMIT");

    // Initiate STK Push AFTER DB commit
    const stkResponse = await payment.initiate(paymentPayload);

    const checkoutRequestId =
      stkResponse?.data?.checkoutRequestID ||
      stkResponse?.data?.CheckoutRequestID;

    if (!checkoutRequestId) {
      throw new Error("Missing CheckoutRequestID from Daraja");
    }

    // Update payment with CheckoutRequestID
    await ussdPool.query(
      `
      UPDATE payments
      SET checkout_request_id = $1
      WHERE id = $2
      `,
      [checkoutRequestId, paymentId]
    );

    return {
      success: true,
      paymentId,
      checkoutRequestId
    };

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
