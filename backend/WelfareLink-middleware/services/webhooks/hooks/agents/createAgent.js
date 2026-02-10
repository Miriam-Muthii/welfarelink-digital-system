import { ApiError } from "../../../../utils/apiErrorHandler.js";
import { erpToLocalUpdatesQueue } from "../../../../../WelfareLink-worker/src/queues/erpToLocalUpdates.queue.js";

export async function createAgent(agent) {
    try {
        // Destructure
        const {
            agent_code,
            agent_name,
            national_id,
            phone,
            status
        } = agent || {};

        // Validate Agent Exists
        if (!agent_code || !agent_name || !phone || !national_id) {
            throw new ApiError (400, "Invalid Agent Payload. Payload Must have: Code, Agent Name and Phone " );
        }

        // Add to Queue
        const job = await erpToLocalUpdatesQueue.add("erpToLocalUpdates", {
            entity: "Agents",
            update_type: "INSERT_AGENT",
            agent_code,
            agent_name,
            national_id,
            phone,
            status,
            created_at: new Date().toISOString()
        });

        console.log(`[Queue Producer] Job successfully added: ${job.id} for Agent ${agent_code}`);
        return { success: true, job };

    } catch (error) {
        // Handle Redis Connection
        console.error(`[Queue Producer Error] Failed to add Agent ${agent?.agent_code} to queue:`, error.message);
        
        // Wrap queue errors in ApiError if no statusCode
        if (!error.statusCode) {
            throw new ApiError(500, `Queueing Failed: ${error.message}`);
        } else {
            throw error; 
        }
    }
}