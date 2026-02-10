import { workerPool } from "../../../../db/pools.js";
import { formatDatetime } from "./helpers/helpers.js";

//Formats a payment row into a job payload object
export async function formatPaymentPayload(row) {
  // Fetch the phone number for ERP registration

  return {
    payment_id: row.id,    
    payment_type: row.payment_type?.toUpperCase(),
    registration: row.registration,      // ERP expects the phone here
    member_id: row.member,
    phone: row.phone,
    amount: row.amount,
    mpesa_reference: row.mpesa_reference,
    failure_desc: row.failure_desc || null,
    source: row.source || null,
    payment_status: row.status,
    checkout_request_id: row.checkout_request_id,
    created_at: formatDatetime(row.created_at),
    synced_to_erp: row.synced_to_erp || false,
    last_synced_at: formatDatetime(row.last_synced_at) || null,
  };
}

// Fetch all PAID or FAILED but unsynced payments from DB
export async function fetchCompletedPayments() {
  try {
    const { rows } = await workerPool.query(`
      SELECT *
      FROM payments
      WHERE status IN ('PAID', 'FAILED')
        AND synced_to_erp = FALSE
    `);

    // Format each row into a payload for the worker
    const formattedRows = [];
    for (const row of rows) {
      formattedRows.push(await formatPaymentPayload(row));
    }

    return formattedRows;
  } catch (err) {
    console.error("Error fetching completed payments:", err);
    return [];
  }
}
