import { cleanMpesaCallback } from "./utils/cleanMpesaCallback.js";
import { savePaymentCallback } from "../ussd/hooks/payment/savePaymentCallback.js";
import { logMpesaCallback } from "./mpesaLogs/logMpesaCallback.js";

const handleCallback = async (callback) => {

    // clean the callback response
    console.log("Incoming Callback:", callback);

    try {
        //log callback
        await logMpesaCallback(callback);

        const cleanCallback = cleanMpesaCallback(callback);

        // Insert or update DB based on resultCode
        await savePaymentCallback(cleanCallback); 

    } catch (error) {
        console.error("Error processing callback:", error);
    }

    };





export default handleCallback;
 