import { workerPool } from "../../../../db/pools.js";
import { formatDatetime } from "./helpers/helpers.js";


// Formats a pending payment into a checkout query payload
export function formatCheckoutQueryPayload(row) {
    return {
      payment_id: row.payment_id,
      checkout_request_id: row.checkout_request_id,
      phone: row.phone,
      created_at: formatDatetime(row.created_at)
    };
  }
  
// Fetch PENDING payments that are ready for STK Query
export async function fetchPendingCheckoutRequests() {
  try {
    const { rows } = await workerPool.query(`
      SELECT *
      FROM payments
      WHERE status = 'PENDING'
        AND checkout_request_id IS NOT NULL
        AND created_at <= NOW() - INTERVAL '120 seconds'
    `);

    return rows.map(formatCheckoutQueryPayload);

  } catch (err) {
    console.error("Error fetching pending checkout requests:", err);
    return [];
  }
}
