import axios from "axios";
import { CONFIG } from "../../../../config/index.js";

export async function getAccessToken() {
  try {
    const auth = Buffer.from(`${CONFIG.mpesa.consumerKey}:${CONFIG.mpesa.consumerSecret}`).toString("base64");
    const url = `${CONFIG.mpesa.baseURL}${CONFIG.mpesa.endpoints.oauth}`;

    const { data } = await axios.get(url, {
      headers: { Authorization: `Basic ${auth}` },
    });

  // return object { access_token and expires_in}
    return data;
  } catch (error) {
    console.error("Failed to get access token:", error?.response?.data || error.message);
    throw new Error("MPESA Auth failed");
  }
}