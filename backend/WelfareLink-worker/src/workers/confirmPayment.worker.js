import { Worker } from "bullmq";
import { CONFIG } from "../../../config/index.js";
import { queryDaraja } from "../../services/mpesa/queryDaraja.js";
import { updatePayment } from "../../services/mpesa/updatePayment.js";

const redisConfig = CONFIG.redis;

const worker = new Worker(
  "confirmPayment",
  async (job) => {
    const { checkout_request_id, phone } = job.data;

    try {
 
      const res = await queryDaraja(checkout_request_id);

      if (!res || !res.CheckoutRequestID) {
        console.warn("Invalid or empty response from Daraja:", res);
        return; // exit early, nothing to update
      }
      // normalize keys for consistency
      const checkoutRequestId = res.CheckoutRequestID || res.checkoutRequestID;
      const resultCode = res.ResultCode || res.resultCode || "UNKNOWN";
      const resultDesc = res.ResultDesc || res.resultDesc || "No Description";
      

      const updateResult  = await updatePayment(
          {
            checkoutRequestId,
            resultCode,
            resultDesc,
            phone,
          },
          "QUERY"
        );
        return updateResult;
      

    } catch (err) {
      console.error(`confirmPayment Worker Error processing payment job ${job.id} for ${checkout_request_id}:`, err);
      throw err; // ensures BullMQ retries
    }
  },
  {
    connection: redisConfig,
    autorun: true,
    concurrency: 5,
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 3000,
    },
    settings: {
      maxStalledCount: 3,
      retryProcessDelay: 5000,
    },
  }
);

// Events
worker.on("completed", (job, result) => {
  console.log(`confirmPayment Worker Job completed successfully: ID ${job.id}`, result);
});

worker.on("failed", (job, err) => {
  console.error(`confirmPayment Worker Job FAILED: ID ${job?.id}`, err.response?.data);
});

worker.on("stalled", (jobId) => {
  console.warn(`confirmPayment Worker Job stalled and will be retried. ID: ${jobId}`);
});

worker.on("error", (err) => {
  console.error("confirmPayment Worker Worker-level ERROR (could kill worker):", err.response?.data);
});

worker.on("closing", () => {
  console.log("confirmPayment Worker Worker is shutting down...");
});

worker.on("drained", () => {
  console.log("confirmPayment Worker Queue is empty. Worker idle.");
});

export default worker;
