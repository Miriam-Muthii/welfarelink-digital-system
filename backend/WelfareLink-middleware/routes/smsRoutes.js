import express from "express";
import receiveWebhook from "../services/sms/receiveWebhook.js";
import sendSMS from "../services/sms/sendSMS.js";
import handleDeliveryReport from "../services/sms/handleDeliveryReport.js";
import { internalApiKeyAuth } from "../middleware/internalAuthorization.js";

const router = express.Router();

/**
 * @route POST /api/v1/sms/webhook
 * @desc Receive webhook from Frappe Cloud when a document is created
 * @access Private (called by Frappe Cloud)
 */
router.post("/webhook", internalApiKeyAuth, async (req, res) => {
  try {
    // Process the webhook asynchronously
    const payload = req.body;
    await receiveWebhook(payload);

    res.status(200).json({
      success: true,
      message: "Webhook received successfully",
    });
  } catch (error) {
    console.error("SMS Webhook Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route POST /api/v1/sms/send
 * @desc Send SMS directly (optional internal route for queued messages)
 * @access Private
 */
router.post("/send", internalApiKeyAuth, async (req, res) => {
  try {
    const { to, message } = req.body;

    if (!to || !message) {
      return res.status(400).json({ error: "Recipient and message are required" });
    }

    const response = await sendSMS({ to, message });

    res.status(200).json({
      success: true,
      message: "SMS sent successfully",
      data: response,
    });
  } catch (error) {
    console.error("Send SMS Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route POST /api/v1/sms/delivery-report
 * @desc Receive delivery reports from the SMS aggregator
 * @access Private or Public (depends on aggregator callback)
 */
router.post("/delivery-report", async (req, res) => {
  try {
    // Respond immediately to aggregator
    res.status(200).json({
      success: true,
      message: "Delivery report received",
    });

    // Process delivery report asynchronously
    await handleDeliveryReport(req.body);
  } catch (error) {
    console.error("Delivery Report Error:", error);
  }
});

export default router;
