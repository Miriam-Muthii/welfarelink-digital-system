import axios from "axios";
import { CONFIG } from "../../../config/index.js";

/**
 * Fetch SMS delivery report from Celcom Africa
 * @param {Object} params
 * @param {string|number} params.message_id - Message ID returned when SMS was sent
 * @returns {Promise<Object>} normalized delivery report
 */
const handleDeliveryReport = async ({ message_id }) => {
  if (!message_id) {
    throw new Error("message_id is required to fetch delivery report");
  }

  try {
    const DLR_API_URL = "https://isms.celcomafrica.com/api/services/getdlr/";

    const payload = {
      partnerID: CONFIG.sms.partner_id,
      apikey: CONFIG.sms.api_key,
      messageID: message_id,
    };

    const { data } = await axios.post(DLR_API_URL, payload, {
      headers: { "Content-Type": "application/json" },
      timeout: 5000,
    });


    const responseItem = data?.responses?.[0];

    if (!responseItem) {
      throw new Error("Invalid DLR response from Celcom");
    }

    const normalizedReport = {
      success: Number(responseItem["respose-code"]) === 200,
      status: responseItem["response-description"], // DELIVERED, FAILED, PENDING
      message_id: responseItem["messageid"],
      mobile: responseItem["mobile"],
      network_id: responseItem["networkid"],
      raw: data,
    };

    console.log("SMS Delivery Report:", normalizedReport);

    /**
     * Update db/ ERPNext/ Retries to be handled later
     */

    return normalizedReport;

  } catch (error) {
    console.error("Failed to fetch delivery report:", {
      message_id,
      error: error.response?.data || error.message,
    });
    throw error;
  }
};

export default handleDeliveryReport;
