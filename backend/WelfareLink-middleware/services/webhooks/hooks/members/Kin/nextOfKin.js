import { ApiError } from "../../../../../utils/apiErrorHandler.js";
import { erpToLocalUpdatesQueue } from "../../../../../../WelfareLink-worker/src/queues/erpToLocalUpdates.queue.js";

export async function createNextOfKin(nextOfKin) {
    try {
        const {
            kin_code,          // optional UPSERT key
            member_code,
            full_name,
            phone,
            national_id,
            updated_via,
            created_at
        } = nextOfKin || {};

        // Validation
        if (!member_code || !full_name || !phone) {
            throw new ApiError(400, 
                "Invalid Next of Kin Payload. Required: member_code, full_name, phone"
            );
        }

        if (
            updated_via &&
            !['USSD','ERP','ADMIN'].includes(updated_via)
        ) {
            throw new ApiError(400, "Invalid updated_via value");
        }

        // Queue job
        const job = await erpToLocalUpdatesQueue.add("erpToLocalUpdates", {
            entity: "MemberNextOfKin",
            update_type: "UPSERT_NEXT_OF_KIN",

            // Identifiers
            kin_code,
            member_code,

            // Next of kin data
            full_name,
            phone,
            national_id,
            updated_via: updated_via || "ERP",

            created_at: created_at || new Date().toISOString(),
            source: updated_via || "ERP"
        });

        console.log(
            `[Queue Producer] Job ${job.id} queued for Next of Kin (${full_name}) of Member ${member_code}`
        );

        return { success: true, job };

    } catch (error) {
        console.error(
            `[Queue Producer Error] Failed to queue Next of Kin for Member ${nextOfKin?.member_code}:`,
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
