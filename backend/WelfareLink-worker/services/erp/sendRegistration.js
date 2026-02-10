import axios from "axios";
import { CONFIG } from "../../../config/index.js";

// Send a registration record to ERP
export async function sendRegistrationToERP(registration) {
  try {
    const url = `${CONFIG.erp.baseURL}/api/resource/Registration`;

    const { data: erpResponse } = await axios.post(url, registration, {
      headers: {
        Authorization: `token ${CONFIG.erp.tokenKey}`,
        "Content-Type": "application/json",
      },
    });

    return {
      success: true,
      message: "Registration synced successfully",
      erpResponse,
    };
  } catch (err) {
    const errorDetails = err?.response?.data || err.message;
    return {
      success: false,
      message: "Error syncing registration",
      error: errorDetails?._server_messages || err
    };
  }
}
