import { Worker } from "bullmq";
import { CONFIG } from "../../../config/index.js";
import { upsertAgentToLocal } from "../jobs_processor/agent/upsertAgentProcess.js";
import { upsertMemberToLocal } from "../jobs_processor/member/upsertMemberProcess.js";
import { upsertDependentToLocal } from "../jobs_processor/member/dependent/upsertDependentProcess.js";
import { upsertNextOfKinLocal } from "../jobs_processor/member/nextOfKin/upsertNextOfKinProcess.js";
import { upsertMemberCoverageToLocal } from "../jobs_processor/member/memberCoverage/upsertMemberCoverageLocal.js";

const redisConfig = CONFIG.redis;

const worker = new Worker(
  "erpToLocalUpdates",
  async (job) => {
    try {
      
      const { update_type } = job.data; // key field that determines the type of update

      let result;

      // handle different scenarios dynamically
      switch (update_type) {
        case "INSERT_AGENT":
          result = await upsertAgentToLocal(job.data);
          break;
          case "INSERT_MEMBER":
            result = await upsertMemberToLocal(job.data);
            break;

          case "UPSERT_DEPENDENT":
            result = await upsertDependentToLocal(job.data);
            break;
          
          case "UPSERT_NEXT_OF_KIN":
            result = await upsertNextOfKinLocal(job.data);
            break;

          case "UPSERT_COVERAGE":
            result = await upsertMemberCoverageToLocal(job.data);
            break;



          //Other update cases to be handled later


        default:
          console.warn(`Unknown update_type "${update_type}" for job ${job.id}`);
          return null;
      }

      console.log(`Agent update job ${job.id} processed successfully`);
      return result;

    } catch (err) {
      console.error(`Agent update job ${job.id} FAILED:`, err);
      throw err; // retry via BullMQ
    }
  },
  {
    connection: redisConfig,
    autorun: true,
    concurrency: 5,
    attempts: 5,
    backoff: { type: "exponential", delay: 3000 },
    settings: { maxStalledCount: 3, retryProcessDelay: 5000 },
  }
);

// Events
worker.on("completed", (job, result) => {
  console.log(`Job ${job.id} (${job.data.update_type}) completed.`);
});

worker.on("failed", (job, err) => {
  // This helps you see the error in the console even if you aren't looking at the dashboard
  console.error(`Job ${job.id} (${job.data?.update_type}) FAILED after ${job.attemptsMade} attempts:`, err.message);
});

worker.on("error", (err) => {
  console.error(" Worker Connection Error:", err);
});
export default worker;
