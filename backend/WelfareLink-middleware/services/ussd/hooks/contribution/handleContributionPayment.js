import { payment } from "../payment/paymentHook.js";
import { ussdPool } from "../../../../../db/pools.js";

/**
 * Handle Contribution Payment (Self or Other Member)
 */
export async function handleContributionPayment(
  memberId,
  paymentPayload,
  phoneToCharge
) {
  console.log(memberId);
  if (!memberId) {
    throw new Error("memberId is required to process contribution payment");
  }

  if (!phoneToCharge) {
    throw new Error("Phone number is required to process payment");
  }

  const parsedPayload = JSON.parse(paymentPayload);
  const client = await ussdPool.connect();

  try {
    await client.query("BEGIN");

    /**
     * 1. Prevent duplicate pending payments
     */
    const existing = await client.query(
      `
      SELECT id
      FROM payments
      WHERE member_id = $1
        AND payment_type = $2
        AND status = 'PENDING'
        AND created_at > now() - interval '2 minutes'
      LIMIT 1
      `,
      [memberId, parsedPayload.paymentType]
    );

    if (existing.rowCount > 0) {
      await client.query("ROLLBACK");
      return {
        success: false,
        message: "A payment is already pending. Please wait."
      };
    }

    /**
     * 2. Insert payment record (before STK)
     */
    const paymentInsert = await client.query(
      `
      INSERT INTO payments (
        payment_type,
        member_id,
        phone,
        amount,
        status,
        created_at
      )
      VALUES ($1, $2, $3, $4, 'PENDING', NOW())
      RETURNING id
      `,
      [
        parsedPayload.paymentType,
        memberId,
        phoneToCharge,
        Number(parsedPayload.amount)
      ]
    );

    const paymentId = paymentInsert.rows[0].id;

    await client.query("COMMIT");

    /**
     * 3. Initiate STK Push (AFTER commit)
     */
    const stkResponse = await payment.initiate(paymentPayload);

    const checkoutRequestId =
      stkResponse?.data?.checkoutRequestID ||
      stkResponse?.data?.CheckoutRequestID;

    if (!checkoutRequestId) {
      throw new Error("Missing CheckoutRequestID from payment gateway");
    }

    /**
     * 4. Update payment with CheckoutRequestID
     */
    await ussdPool.query(
      `
      UPDATE payments
      SET checkout_request_id = $1,
          updated_at = NOW()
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
