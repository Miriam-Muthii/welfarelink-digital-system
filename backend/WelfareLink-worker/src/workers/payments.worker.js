import { Worker } from "bullmq";
import { CONFIG } from "../../../config/index.js";
import { processPayment } from "../jobs_processor/processPayment.job.js";

const redisConfig = CONFIG.redis;

const worker = new Worker(
  "syncPayment",
  async (job) => {

    const result = await processPayment(job.data);
    
    return result;
    },
  {
    connection: redisConfig,
    autorun: true,

    // Improve stability
    concurrency: 5,

    // Retry behavior
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 3000,
    },

    // Detect and retry stalled jobs
    settings: {
      maxStalledCount: 3,
      retryProcessDelay: 5000,
    }
  }
);

//Events
worker.on("completed", (job, result) => {
  console.log(`Payment sync completed: job ${job.id}`);
});

worker.on("failed", (job, err) => {
  console.error(`Payment sync FAILED: job ${job?.id}`, err);
});

worker.on("stalled", (jobId) => {
  console.warn(`Payment job stalled and will retry. ID: ${jobId}`);
});

worker.on("error", (err) => {
  console.error("Worker-level ERROR (may crash worker):", err);
});

worker.on("closing", () => {
  console.log("Payment worker is shutting down...");
});

worker.on("drained", () => {
  console.log("Payment queue empty — worker idle.");
});

export default worker;
