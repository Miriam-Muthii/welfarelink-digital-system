import { upsertMemberService } from "../../../services/local/member/upsertMemberService.js";
import { formatDatetime } from "../../producers/utils/helpers/helpers.js";
import { normalizePhone } from "../../../../WelfareLink-middleware/services/ussd/utils/validators/inputValidators.js";
/**
 * Job: Insert/Update Member in Local DB
 */
export async function upsertMemberToLocal(jobData) {
  try {
    // Validate job data exists
    if (!jobData) {
      throw new Error("No job data provided for local member insertion");
    }

    // Data Cleaning & Formatting
    let cleanedData;
    try {
      cleanedData = {
        member_code: jobData.member_code,
        full_name: jobData.full_name,
        phone: jobData.phone ? normalizePhone(jobData.phone) : null,
        national_id: jobData.national_id,
        dob: jobData.dob ? formatDatetime(jobData.dob) : null,
        gender: jobData.gender || null,
        status: jobData.status || "ACTIVE",
        source: jobData.source || "ERP",
        created_at: jobData.created_at ? formatDatetime(jobData.created_at) : null
      };

      // Critical validation
      if (!cleanedData.member_code || !cleanedData.phone) {
        throw new Error("Missing critical fields: member_code or phone");
      }

    } catch (formatError) {
      console.error(`[Data Transformation Error] Member ${jobData?.member_code}:`, formatError.message);
      throw new Error(`Data formatting failed: ${formatError.message}`);
    }

    // Call the local service to insert/update member
    const result = await upsertMemberService(cleanedData);

    // Check service result
    if (!result || !result.success) {
      const reason = result?.message || "Internal Service Error";
      throw new Error(`Inserting/Updating Member Locally Failed: ${reason}`);
    }

    // Return ERP response if needed
    return result.erpResponse;

  } catch (error) {
    // Error Logging
    console.error(`[Job Error] insertMemberLocal failed for ${jobData?.member_code || 'Unknown Member'}:`, error.message);

    // Rethrow so the queue/worker can retry
    throw error;
  }
}
