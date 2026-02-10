import { workerPool } from "../../../../../db/pools.js";

export async function savePaymentCallback(data) {
  const source = "CALLBACK";

  const {
    checkoutRequestId,
    resultCode,
    resultDesc,
    mpesaReceipt,
  } = data;

  console.log("Payment callback received:", data);

  const client = await workerPool.connect();


  try {

    await client.query("BEGIN");

    // Fetch the payment row by checkout_request_id
    const paymentRes = await client.query(
      `SELECT id, registration_id, phone
       FROM payments
       WHERE checkout_request_id = $1
       FOR UPDATE`,
      [checkoutRequestId]
    );

    if (paymentRes.rowCount === 0) {
      await client.query("ROLLBACK");
      console.error(`Payment not found for checkout_request_id=${checkoutRequestId}`);
      return null;
    }

    const payment = paymentRes.rows[0];

     // Update payment status
     const status = String(resultCode) === "0" ? "PAID" : "FAILED";

     const updatePaymentQuery = `
       UPDATE payments
       SET status = $1,
           mpesa_reference = $2,
           failure_desc = $3,
           updated_at = NOW(),
           source = $4
       WHERE id = $5
     `;
 
     await client.query(updatePaymentQuery, [
       status,
       mpesaReceipt || null,
       resultDesc || null,
       source,
       payment.id,
     ]);

    // Update registration using registration_id
    await client.query(
      `UPDATE registrations
       SET payment_status = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [status, payment.registration_id]
    );

    await client.query("COMMIT");

    return { status, checkoutRequestId, reason: resultDesc };

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Error processing payment callback:", err);
    throw err;
  } finally {
    client.release();
  }
}

