import { workerPool } from "../../../../db/pools.js";

// Stores the raw MPESA callback payload exactly as received.

export async function logMpesaCallback(data) {
 
    const callback = data.Body.stkCallback;


  const checkoutRequestId =
  callback?.CheckoutRequestID ||  
  callback?.checkoutRequestId ||
  null;

  try {
    await workerPool.query(
      `
      INSERT INTO mpesa_callbacks_log (checkout_request_id, payload)
      VALUES ($1, $2)
      `,
      [checkoutRequestId, data]
    );
  } catch (err) {
    // Logging failure must not block payment processing
    console.error("Failed to log MPESA callback:", err);
  }
}
