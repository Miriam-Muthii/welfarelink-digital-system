import axios from 'axios';
import { timestamp } from './utils/timestamp.js';
import { CONFIG } from '../../../config/index.js';

/**
 * Initiates STK Push for Lipa Na Mpesa
 */
const initiateSTKPush = async ({ phone, amount, accountReference, description, access_token }) => {
  try {


    if (!phone) {
      return res.status(400).json({ error: "Phone number is required" });
    }

    // Format phone number to 254XXX
    const formattedNumber = `254${phone.replace(/^(\+?254|0)/, '')}`;

    // Callback URL
    const domain = CONFIG.domain;
    if (!domain) {
      return res.status(500).json({ error: "Callback URL not configured" });
    }

    // Generate password
    const password = Buffer.from(
      `${CONFIG.mpesa.BusinessShortCode}${CONFIG.mpesa.passkey}${timestamp}`
    ).toString('base64');

    // STK Push request body
    const stkBody = {
      BusinessShortCode: CONFIG.mpesa.BusinessShortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: formattedNumber,
      PartyB: CONFIG.mpesa.BusinessShortCode,
      PhoneNumber: formattedNumber,
      CallBackURL: `${domain}/api/v1/mpesa/callback`,
      AccountReference: accountReference,
      TransactionDesc: description
    };


    //STK Push URL

    const stkPushUrl = `${CONFIG.mpesa.baseURL}${CONFIG.mpesa.endpoints.stkPush}`;
    // Make STK push request


    const { data: stkPushResponse } = await axios.post(
      stkPushUrl, stkBody,
      {
        headers: {
          Authorization: `Bearer ${access_token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return stkPushResponse;

  } catch (error) {
    console.error("STK Push Error:", error.response?.data);
  }
};

export default initiateSTKPush;
