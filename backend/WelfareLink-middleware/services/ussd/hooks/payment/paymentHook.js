import axios from "axios";
import { CONFIG } from "../../../../../config/index.js";

const BASE_URL = CONFIG.domain;
const API_KEY = CONFIG.internalApiKey

export const payment = {
  initiate: async (payload) => {
    try {

        //Send stk push request


        const stkResponse = await axios.post(
            `${BASE_URL}/api/v1/mpesa/stkpush`,
            payload,
            {
            headers: {
                "Content-Type": "application/json",
                "x-api-key": API_KEY
            }
            }
        );

      const checkoutID = stkResponse?.data?.data?.CheckoutRequestID;

      return {
        success: true,
        code: 200,
        message: "STK Push sent. Enter your PIN to complete payment.",
        data: {
          checkoutRequestID: checkoutID,
        },
      };

    } catch (err) {
      console.error("STK Push error:", err.response?.data || err.message);

      return {
        success: false,
        code: 500,
        message: "Failed to initiate payment. Try again.",
        error: err.response?.data || err.message
      };
    }
  },
};
