// producers/stkQueryProducer.js
import { confirmPaymentQueue } from "../queues/confirmPayment.queue.js";
import { fetchPendingCheckoutRequests } from "./utils/fetchCheckoutRequestId.js";

export async function enqueueSTKQuery() {
  const payments = await fetchPendingCheckoutRequests();

  if (!payments.length) {
    return;
  }

  for (const payment of payments) {
    await confirmPaymentQueue.add(
      "confirmPayment",
      {
        payment_id: payment.payment_id,
        checkout_request_id: payment.checkout_request_id,
        phone: payment.phone
      },
      {
        jobId: payment.checkout_request_id, // idempotency
        removeOnComplete: false,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: "fixed",
          delay: 10000
        }
      }
    );
  }
}
