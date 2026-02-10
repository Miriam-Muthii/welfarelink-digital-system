import { fetchCompletedPayments } from "./utils/fetchPayment.js";
import { paymentsQueue } from "../queues/payments.queue.js";

export async function enqueueCompletedPayments() {
  try {
    const payments = await fetchCompletedPayments();

    if (!payments.length) {
      console.log("No completed payments found to enqueue.");
      return;
    }

    for (const payment of payments) {
      try {
        //add payments to the queue
        await paymentsQueue.add("syncPayment", payment, {
            jobId: `payment_${payment.payment_id}`,
            attempts: 5,
            delay: 60_000,
            backoff: { type: "exponential", delay: 20000 }
        });
        console.log(`Queued payment job for payment_id=${payment.payment_id}`);
      } catch (jobErr) {
        console.error(`Failed to enqueue payment_id=${payment.payment_id}:`, jobErr);
      }
    }
  } catch (err) {
    console.error("Error fetching completed payments:", err);
  }
}
