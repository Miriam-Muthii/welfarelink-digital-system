import axios from "axios";
import { CONFIG } from "../../../config/index.js";
import {timestamp} from "./utils/timestamp.js"
 // Checking Status of a transaction

const verifyPayment = async (access_token, checkoutRequestID) => {

  try {

    //the Daraja Query endpoint
    const MpesaStkQueryEndpoint = `${CONFIG.mpesa.baseURL}${CONFIG.mpesa.endpoints.stkQuery}`

    //generate the password
    const password = Buffer.from(
      `${CONFIG.mpesa.BusinessShortCode}${CONFIG.mpesa.passkey}${timestamp}`
    ).toString('base64');

    //Query Payload
    const queryPayload = {
      "BusinessShortCode": CONFIG.mpesa.BusinessShortCode,
      "Password": password,
      "Timestamp": timestamp,
      "CheckoutRequestID": checkoutRequestID
    };

   const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

   const maxRetries = 8;
   const delay = 15000; // 15 seconds
 
   
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const { data: result } = await axios.post(MpesaStkQueryEndpoint, queryPayload, {
          headers: {
            Authorization: `Bearer ${access_token}`,
            'Content-Type': 'application/json'
          },
          timeout: 20000 // 20s timeout for slow M-Pesa responses
        });

        if (result?.ResultCode != 4999) {
          // exit immediately with the result
          return result;
        }
      } catch (error) {
        const errData = error?.response?.data || error.message;
        console.error("Query Error:", errData);

        // Check if API returned "transaction does not exist" inside error
        if (errData?.errorMessage) {
          return {
            ResultCode: 'NOT_FOUND',
            ResultDesc: errData.errorMessage,
            checkoutRequestID
          };
        }
        
      }

      // wait before next attempt
      await sleep(delay);
    }

  
    return {
      ResultCode: "UNKNOWN",
      ResultDesc: "Max retries reached or network errors",
      checkoutRequestID
    };

  } catch (error) {
    console.error("Verify Payment Fatal Error:", error?.response?.data || error.message || error);
  
    return {
      ResultCode: "ERROR",
      ResultDesc: "STK Query failed due to unexpected error",
      error: error?.response?.data || error.message,
      checkoutRequestID
    };
  }
  


  }
   

export default verifyPayment;