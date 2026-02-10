import { workerPool } from "../../../../db/pools.js";
import { formatDatetime } from "./helpers/helpers.js";
/**
 * Fetch registrations that not yet synced to ERPNext
 */
export async function fetchUnsyncedRegistrations() {
  const query = `
    SELECT 
      id,
      full_name,
      national_id,
      phone,
      package,
      category,
      payment_frequency,
      agent_code,
      payment_status,
      registration_date,
      member_code,
      synced_to_erp,
      last_synced_at,
      updated_at
    FROM registrations
    WHERE synced_to_erp = FALSE OR synced_to_erp IS NULL
  `;

  try {
    const { rows } = await workerPool.query(query);
    
    // Map rows to payload objects
    const payloads = rows.map((row) => ({
      registration_id: row.id,
      full_name: row.full_name,
      phone: row.phone,
      national_id: row.national_id,
      package: row.package,
      package_category: row.category,
      contribution_frequency: row.payment_frequency,
      agent_code: row.agent_code || null,
      registration_date: formatDatetime(row.registration_date),
      payment_status: row.payment_status,
      synced_to_erp: Boolean(row.synced_to_erp),
      last_synced_at: formatDatetime(row.last_synced_at)
    
    }));

    return payloads;

  } catch (err) {
    console.error("Error fetching unsynced registrations:", err);
    throw err;
  }
}
