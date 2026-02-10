import { ussdPool } from "../../../db/pools.js";
import { sendRegistrationToERP } from "../../services/erp/sendRegistration.js";

//Process a single registration and sync it to ERP
 
export async function processRegistration(registration) {
 
    // Check if payment id exists
    if (!registration.registration_id) {
      console.error(`Payment job failed: No member associated with payment_id=${registration.registration_id}`);
      throw new Error(`Payment ${registration.registration_id} has no associated member`);
    }
    
    // Call ERP
    const erpResponse = await sendRegistrationToERP(registration);

    // Check ERP response
    if (!erpResponse || !erpResponse.success) {
      console.warn(`ERP failed for registration_id=${registration.registration_id}`, erpResponse);
      throw new Error(
        `ERP sync failed for payment_id=${registration.registration_id}: ${JSON.stringify(erpResponse)}`
      );
    }

    // Mark synced in DB only if ERP confirmed success
    const result = await ussdPool.query(
      `UPDATE registrations SET synced_to_erp = TRUE, last_synced_at = NOW() WHERE id = $1`,
      [registration.registration_id]
    );

    if (result.rowCount === 0) {
      throw new Error(
        `No registration row updated for id=${registration.registration_id}`
      );
    }

    return {
      success: true,
      message: "Registration synced successfully",
      erpResponse
    };
}
