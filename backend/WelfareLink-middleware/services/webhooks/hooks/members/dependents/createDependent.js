import { ApiError } from "../../../../../utils/apiErrorHandler.js";
import { erpToLocalUpdatesQueue } from "../../../../../../WelfareLink-worker/src/queues/erpToLocalUpdates.queue.js";

export async function createDependent(dependent) {
    try {
        const {
            dependent_code,   // optional but recommended for UPSERT
            member_code,
            full_name,
            relationship,
            dob,
            national_id,
            gender,
            is_active,
            updated_via,
            created_at
        } = dependent || {};

        // Validation
        if (!member_code || !full_name || !relationship) {
            throw new ApiError(400,
                "Invalid Dependent Payload. Required: member_code, full_name, relationship"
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
            entity: "MemberDependents",
            update_type: "UPSERT_DEPENDENT",

            // Identifiers
            dependent_code,   // if dependent code is undefined, worker treats as INSERT
            member_code,

            // Dependent data
            full_name,
            relationship,
            dob,
            national_id,
            gender,
            is_active: is_active ?? true,
            updated_via: updated_via || "ERP",

            created_at: created_at || new Date().toISOString(),
            source: updated_via || "ERP"
        });

        console.log(
            `[Queue Producer] Job ${job.id} queued for Dependent (${full_name}) of Member ${member_code}`
        );

        return { success: true, job };

    } catch (error) {
        console.error(
            `[Queue Producer Error] Failed to queue Dependent for Member ${dependent?.member_code}:`,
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
