import axios from "axios";
import { CONFIG } from "../../../config/index.js";

// Send a payment record to ERP
export async function sendPaymentToERP(payment) {
  try {
    const url = `${CONFIG.erp.baseURL}/api/resource/Payment`;

    const { data: erpResponse } = await axios.post(url, payment, {
      headers: {
        Authorization: `token ${CONFIG.erp.tokenKey}`,
        "Content-Type": "application/json",
      },
    });

    return {
      success: true,
      message: "Payment synced successfully",
      erpResponse,
    };
  } catch (err) {
    const errorDetails = err?.response?.data || err.message;
    console.error(`Failed to sync payment_id=${payment?.payment_id}`, errorDetails);

    return {
      success: false,
      message: "Error syncing payment",
      error: errorDetails,
      payment: payment, 
      err
    };
  }
}
  