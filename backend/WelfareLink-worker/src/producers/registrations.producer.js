import { registrationQueue } from "../queues/registration.queue.js";
import { fetchUnsyncedRegistrations } from "./utils/fetchRegistrations.js";

/**
 * Fetch unsynced registrations and enqueue them to registrationQueue
 */
export async function enqueueRegistrations() {
  try {
    const registrations = await fetchUnsyncedRegistrations();
    
    for (const reg of registrations) {
      await registrationQueue.add("syncRegistration", reg, {
        jobId: `registration_${reg.registration_id}`,
        attempts: 5,                  // retry up to 5 times
        backoff: { type: "exponential", delay: 5000 } // 5s exponential backoff
      });
    }

  } catch (err) {
    console.error("Error enqueuing registrations:", err);
  }
}
