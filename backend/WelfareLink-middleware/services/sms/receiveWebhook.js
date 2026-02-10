import sendSMS from "./sendSMS.js";
import { mergeMessage } from "./utils/helpers.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// ES module replacement for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to JSON message templates
const messagesPath = path.join(
    __dirname,
    "notifications",
    "messages.json"
  );

/**
 * Process incoming webhook from Frappe Cloud
 * @param {Object} payload - The webhook data from Frappe
 * @returns {Promise<void>}
 */
const receiveWebhook = async (payload) => {
  try {

    if (!payload) {
      throw new Error("Invalid webhook payload: payload is undefined");
    }

    console.log(payload);
    
    const { doctype, phone } = payload;
    
    if (!doctype) {
      throw new Error("Invalid webhook payload: missing doctype");
    }
    


    // Load message templates
    const messagesRaw = fs.readFileSync(messagesPath, "utf-8");
    const messages = JSON.parse(messagesRaw);

    // Get the template for this doctype
    let messageTemplate = messages[doctype];
    if (!messageTemplate) {
      console.warn(`No template found for doctype: ${doctype}. Using default message.`);
      messageTemplate = "Hello {{ full_name }}, your request has been received.";
    }

    const finalMessage = mergeMessage(messageTemplate, payload);

    await sendSMS({
      to: phone, // assuming Frappe sends phone in payload
      message: finalMessage,
    });

  } catch (error) {
    console.error("Error in receiveWebhook:", error);
    throw error;
  }
};

export default receiveWebhook;
