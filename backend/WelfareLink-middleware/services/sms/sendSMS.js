import axios from "axios";
import { CONFIG } from "../../../config/index.js";

/**
 * Send SMS via Celcom Africa SMS Gateway
 * @param {Object} params
 * @param {string} params.to - Recipient phone number (e.g. 0712345678)
 * @param {string} params.message - SMS message text
 * @returns {Promise<Object>}
 */
const sendSMS = async ({ to, message }) => {
  if (!to || !message) {
    throw new Error("Recipient (to) and message are required");
  }

  try {
    const SMS_API_URL = "https://isms.celcomafrica.com/api/services/sendsms/";

    const payload = {
      partnerID: CONFIG.sms.partner_id,
      apikey: CONFIG.sms.api_key,
      mobile: to,
      message: message,
      shortcode: CONFIG.sms.shortcode || "WelfareLink",
      pass_type: "plain",
    };

    const {data} = await axios.post(SMS_API_URL, payload, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 5000,
    });
    const responseItem = data?.responses?.[0];

    if (!responseItem) {
      throw new Error("Invalid SMS aggregator response");
    }

    const success = Number(responseItem["response-code"]) === 200;

    const normalizedResponse = {
      success,
      status_code: responseItem["response-code"],
      status_message: responseItem["response-description"],
      message_id: responseItem["messageid"],
      mobile: responseItem["mobile"],
      network_id: responseItem["networkid"],
    };

    if (!success) {
      console.error("SMS rejected by aggregator:", normalizedResponse);
      throw new Error(responseItem["response-description"]);
    }

    return normalizedResponse;

  } catch (error) {
    console.error("Failed to send SMS:", {
      to,
      error: error.response?.data || error.message,
    });

    throw error;
  }
};

export default sendSMS;
