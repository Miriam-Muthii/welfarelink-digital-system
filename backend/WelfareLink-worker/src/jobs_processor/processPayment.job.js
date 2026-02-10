import { workerPool } from "../../../db/pools.js";
import { sendPaymentToERP } from "../../services/erp/sendPaymentToERP.js";

//Process a single payment and sync it to ERP

export async function processPayment(payment) {

  // Check if payment id exists
    if (!payment.payment_id) {
      console.error(`Payment job failed: No member associated with payment_id=${payment.payment_id}`);
      throw new Error(`Payment ${payment} has no associated member`);
    }

    console.log(` Sending payment to ERP: payment_id=${payment.payment_id}`);

    // Send payment to ERP
    const erpResponse = await sendPaymentToERP(payment);

    // Check ERP response
    if (!erpResponse || !erpResponse.success) {
      console.warn(` ERP rejected payment_id=${payment.payment_id}`, erpResponse);
      throw new Error(
        `ERP sync failed for payment_id=${payment.payment_id}: ${JSON.stringify(erpResponse)}`
      );
    }

    // Update DB only if ERP confirmed success
    const result = await workerPool.query(
      `UPDATE payments 
       SET synced_to_erp = TRUE, last_synced_at = NOW()
       WHERE id = $1`,
      [payment.payment_id]
    );

    if (result.rowCount === 0) {
      throw new Error(
        `Payment not found: id=${registration.registration_id}`
      );
    }
  
    return {
      success: true,
      message: "Payment synced successfully",
      erpResponse
    };
}
