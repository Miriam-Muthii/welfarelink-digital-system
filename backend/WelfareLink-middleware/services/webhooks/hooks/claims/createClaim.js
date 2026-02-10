import { ApiError } from "../../../../utils/apiErrorHandler.js";
import { erpToLocalUpdatesQueue } from "../../../../../WelfareLink-worker/src/queues/erpToLocalUpdates.queue.js";

export async function createClaim(claim) {
    try {
        // Destructure payload
        const {
            claim_code,
            member_code,          
            claim_type,
            claim_amount,
            service_provider,
            provider_contact,
            status,
            submitted_at,
            settled_at,
            created_at
        } = claim || {};

        console.log(claim);

        // validate key fields
        if (!claim_code || !member_code || !claim_amount || !service_provider || !provider_contact) {
            throw new ApiError( 400,
                "Invalid Claim Payload. Required: claim_code, member_code, claim_amount, service_provider, provider_contact"
            );
        }

        if (!['AFYA YETU', 'HYBRID PLAN', 'LAST EXPENSE'].includes(claim_type)) {
            throw new ApiError(400, "Invalid claim_type. Allowed: AFYA YETU, HYBRID PLAN, LAST EXPENSE");
        }

        if (
            status &&
            !['SAVED','SUBMITTED','APPROVED','SETTLED','REJECTED'].includes(status)
        ) {
            throw new ApiError(400, "Invalid claim status");
        }

        // Push Data to Queue
        const job = await erpToLocalUpdatesQueue.add("erpToLocalUpdates", {
            entity: "Claims",
            update_type: "UPSERT_CLAIM",

            // Identifiers
            claim_code,
            member_code,

            // Claim details
            claim_type,
            claim_amount,
            service_provider,
            provider_contact,
            status: status || "SAVED",

            // Timestamps
            submitted_at,
            settled_at,
            created_at: created_at || new Date().toISOString(),

            source: "ERP"
        });

        console.log(
            `[Queue Producer] Job ${job.id} queued for Claim ${claim_code}`
        );

        return { success: true, job };

    } catch (error) {
        console.error(
            `[Queue Producer Error] Failed to queue Claim ${claim?.claim_code}:`,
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
