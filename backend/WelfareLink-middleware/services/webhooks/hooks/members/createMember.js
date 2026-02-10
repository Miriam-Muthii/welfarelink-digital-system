import { erpToLocalUpdatesQueue } from "../../../../../WelfareLink-worker/src/queues/erpToLocalUpdates.queue.js";
import { ApiError } from "../../../../utils/apiErrorHandler.js";

export async function createMember(member) {
    try {
        const {
            //member details
            member_code,
            full_name,
            phone,
            national_id,
            dob,
            gender,
            status,
            created_at
        } = member || {};

        // Validate MUST-HAVE date exists
        if (!member_code || !full_name || !phone || !national_id) {
            throw new ApiError(400, 
                "Invalid Member Payload. Required: member_code, member_name, phone, national_id"
            );
        }

        // Push the member to the Queue
        const job = await erpToLocalUpdatesQueue.add("erpToLocalUpdates", {
            entity: "Members",
            update_type: "INSERT_MEMBER",

            // Core member data
            member_code,
            full_name: full_name,
            phone,
            national_id,
            dob,
            gender,
            status: status || "ACTIVE",
            source: "ERP",
            created_at: created_at || new Date().toISOString()
        });

        console.log(
            `[Queue Producer] Job ${job.id} queued for Member ${member_code}`
        );

        return { success: true, job };

    } catch (error) {
        console.error(
            `[Queue Producer Error] Failed to queue Member ${member?.member_code}:`,
            error.message
        );
        
        // Wrap queue errors in ApiError if no statusCode
        if (!error.statusCode) {
            throw new ApiError(500, `Queueing Failed: ${error.message}`);
        } else {
            throw error; 
        }
    }
}
