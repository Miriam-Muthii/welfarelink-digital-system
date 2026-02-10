// routes/mpesaRoutes.js
import express from "express";
import initiateSTKPush from "../services/m-pesa/initiateStk.js";
import { authToken } from '../services/m-pesa/middlewares/mpesaAuthorization.js';
import { internalApiKeyAuth } from "../middleware/internalAuthorization.js";
import verifyPayment from "../services/m-pesa/verifyPayment.js";
import handleCallback  from "../services/m-pesa/callbackHandler.js";

const router = express.Router();

/**
 * @route POST /api/v1/mpesa/stkpush
 * @desc Initiate M-Pesa STK Push (C2B Payment)
 * @forAccessBy Privately accessible/ called by ERPNext and USSD.
 */
router.post("/stkpush", authToken, internalApiKeyAuth, async (req, res) => {
  try {
    
    const { phone, amount, accountReference, description } = req.body;

    if (!phone || !amount ||!accountReference) {
      return res.status(400).json({ error: "Phone and amount are required" });
    }


    // Access token from auth middleware
    const access_token = req.authData?.access_token;

    if (!access_token) {
      return res.status(401).json({ error: "Access token missing" });
    }

    //Send it to the STK Push Function

    const response = await initiateSTKPush({
      phone,
      amount,
      accountReference,
      description,
      access_token,
    });

    res.status(200).json({
      success: true,
      message: "STK push initiated successfully",
      data: response,
    });
  } catch (error) {
    console.error("STK Push Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route POST /api/v1/mpesa/verify
 * @desc Verify Payment Status by CheckoutRequestID
 * @forAccessBy Private
 */
router.post("/verifyPayment", authToken, internalApiKeyAuth, async (req, res) => {
  try {

    // Access token from auth middleware
    const access_token = req.authData?.access_token;

    if (!access_token) {
      return res.status(401).json({ error: "Access token missing" });
    }

    console.log(req.body);
      
    const { checkoutRequestID } = req.body;

    if (!checkoutRequestID) {
      return res
        .status(400)
        .json({ error: "checkoutRequestID is required for verification" });
    }

    const result = await verifyPayment(access_token, checkoutRequestID);
    res.status(200).json(result);
    
  } catch (error) {
    console.error("Verify Payment Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route POST /api/v1/mpesa/callback
 * @desc M-Pesa Callback URL (Safaricom sends payment results here)
 * @access Public (must be open for Safaricom)
 */
router.post("/callback", async (req, res) => {
  try {
  
    //respond to saf immediately
    res.status(200).json({ 
      success: true, 
      message: 'Callback Received Successfully',
    });

   // Continue processing after sending response
   console.log("Incoming Callback:", req.body);

   try {
       await handleCallback(req.body);
   } catch (error) {
       console.error("Error processing callback:", error);
   }


  } catch (error) {
    console.error("Callback Error:", error);
    res.status(500).json({ success: false, Message: "Callback Failed" });
  }
});

export default router;
