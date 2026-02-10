import verifyPayment from "../../../WelfareLink-middleware/services/m-pesa/verifyPayment.js";
import { getAccessToken } from "./utils/authorization.js";
/**
 * Queries your internal /verifyPayment endpoint for a given checkoutRequestID
 * @param {string} checkoutRequestID - The checkout request ID to verify
 */
export async function queryDaraja(checkoutRequestID) {
  if (!checkoutRequestID) throw new Error("checkoutRequestID is required");
 

  try {

    const res = await getAccessToken();
    const access_token = res.access_token

    const data  = await verifyPayment(access_token, checkoutRequestID);
    return data;

  } catch (err) {
    console.error(`Error verifying Payment for ${checkoutRequestID}:`, err.response?.data || err.message);
    throw err;
  }
}