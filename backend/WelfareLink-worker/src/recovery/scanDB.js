import { enqueueRegistrations } from "../producers/registrations.producer.js";
import { enqueueCompletedPayments } from "../producers/payments.producer.js";
import { enqueueSTKQuery } from "../producers/confirmPayment.producer.js";
import { confirmPaymentQueue } from "../queues/confirmPayment.queue.js";
import { erpToLocalUpdatesQueue } from "../queues/erpToLocalUpdates.queue.js";

export async function scanDB() {
  // Registrations
  await enqueueRegistrations();

  // Payments - format payload before adding to queue
  await enqueueCompletedPayments();

  // Confirm Payments
  await enqueueSTKQuery();


}

// Run every 2 minutes
setInterval(() => {
    scanDB();
}, 2 * 60 * 1000);
  
  // run immediately at server startup
  scanDB();
