import { normalizePhone } from "../../ussd/utils/validators/inputValidators.js"; 
export function cleanMpesaCallback(callback) {

    //Reject callback if the format is wrong
    if (!callback?.Body?.stkCallback) {
        return { error: "Invalid callback format" };
    }

    const stk = callback.Body.stkCallback;

    // Base fields
    const cleaned = {
        merchantRequestId: stk.MerchantRequestID,
        checkoutRequestId: stk.CheckoutRequestID,
        resultCode: stk.ResultCode,
        resultDesc: stk.ResultDesc,
        amount: null,
        mpesaReceipt: null,
        transactionDate: null,
        phone: null
    };

    // If payment failed/cancelled, no metadata
    if (!stk.CallbackMetadata?.Item) return cleaned;

    // Extract metadata items
    stk.CallbackMetadata.Item.forEach(item => {
        switch (item.Name) {
            case "Amount":
                cleaned.amount = item.Value;
                break;

            case "MpesaReceiptNumber":
                cleaned.mpesaReceipt = item.Value;
                break;

            case "TransactionDate":
                cleaned.transactionDate = parseMpesaTimestamp(item.Value);
                break;

            case "PhoneNumber":
                cleaned.phone = normalizePhone(item.Value.toString());
                break;
        }
    });

    return cleaned;
}

//Convert MPESA timestamp (YYYYMMDDHHMMSS) to a usable format

function parseMpesaTimestamp(ts) {
    if (!ts) return null;
    const year = ts.toString().substring(0, 4);
    const month = ts.toString().substring(4, 6);
    const day = ts.toString().substring(6, 8);
    const hour = ts.toString().substring(8, 10);
    const minute = ts.toString().substring(10, 12);
    const second = ts.toString().substring(12, 14);
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}
