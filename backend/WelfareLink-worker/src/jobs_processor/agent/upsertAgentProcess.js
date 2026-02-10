import { upsertAgentService } from "../../../services/local/agent/insertAgentService.js";
import { formatDatetime } from "../../producers/utils/helpers/helpers.js";
import { normalizePhone } from "../../../../WelfareLink-middleware/services/ussd/utils/validators/inputValidators.js";

/**
 * Job: update ERP Registration
 */
export async function upsertAgentToLocal(jobData) {
  try {
    // Validate input exists
    if (!jobData) {
      throw new Error("No job data provided for local agent insertion");
    }

      // Data Cleaning & Formatting
      let cleanedData;

      try {

          cleanedData = {
              agent_code: jobData.agent_code,
              agent_name: jobData.agent_name,
              created_at: jobData.created_at ? formatDatetime(jobData.created_at) : null,
              national_id: jobData.national_id,
              phone: jobData.phone ? normalizePhone(jobData.phone) : null,
              status: jobData.status || "ACTIVE"
          };
      
          if (!cleanedData.agent_code || !cleanedData.phone) {
              throw new Error(`Missing critical fields: agent_code or phone`);
          }
      
      } catch (formatError) {
          console.error(`[Data Transformation Error] Agent ${jobData?.agent_code}:`, formatError.message);
          throw new Error(`Data formatting failed: ${formatError.message}`);
      }
    
    // Proceed to service call with cleanedData...
    const result = await upsertAgentService(cleanedData);

    // Check for logic failures
    if (!result || !result.success) {
      // Pass the specific error
      const reason = result?.message || "Internal Service Error";
      throw new Error(`Inserting Agents Locally Failed: ${reason}`);
    }

    return result.erpResponse;

  } catch (error) {
    // Error Logging
    console.error(`[Job Error] insertAgentLocal failed for ${jobData?.agent_code || 'Unknown Agent'}:`, error.message);

    // Rethrow to let the Queue/Worker (e.g., BullMQ) know the job failed and should be retried
    throw error; 
  }
}
