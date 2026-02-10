// registration.worker.js

import { Worker } from "bullmq";
import { CONFIG } from "../../../config/index.js";
import { processRegistration } from "../jobs_processor/processRegistration.job.js";

const redisConfig = CONFIG.redis;

const worker = new Worker(
  "syncRegistration",
  async (job) => {
      console.log(`Registration data:`, job.data);

      const result = await processRegistration(job.data);

      return result;

  },
  {
    connection: redisConfig,
    autorun: true,
    concurrency: 5,

    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 5000,
    },

    settings: {
      maxStalledCount: 3,
      retryProcessDelay: 5000, // retry stalled jobs
    }
  }
);

//Events

worker.on("completed", (job) =>
  console.log(`Registration synced successfully: job ${job.id}`)
);

worker.on("failed", (job, err) =>
  console.error(`Registration sync FAILED`, {
    jobId: job?.id,
    registration_id: job?.data?.registration_id,
    reason: err?.message || job?.failedReason,
    attemptsMade: job?.attemptsMade,
    maxAttempts: job?.opts?.attempts,
  })
);

worker.on("stalled", (jobId) =>
  console.warn(`Registration job stalled — retrying. ID: ${jobId}`)
);

worker.on("error", (err) =>
  console.error("Worker-level error for registration:", err)
);

worker.on("drained", () =>
  console.log("Registration queue empty — worker idle.")
);

export default worker;
