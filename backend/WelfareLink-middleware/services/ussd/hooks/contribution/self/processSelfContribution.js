import { handleContributionPayment } from "../handleContributionPayment.js";

/**
 * Hook: Process Self Contribution Amount
 */
export async function processSelfContribution(payload, session) {
  try {
    const collected = session.collected || {};

    const member = collected.member;
    if (!member) {
      return {
        nextNode: "payments.error_processing_payment"
      };
    
    }
    
    const member_id = member?.id;

    const amount = collected.selfAmount?.label;

    // const amount = collected.member?.due_amount;

    if (amount === undefined || amount === null) {
      return {
        nextNode: "payments.payment_self_enter_amount",
      };
    }


    // Resolve phone to charge
    const phoneToCharge = session.msisdn || null;

    if (!phoneToCharge) {
        console.warn(`No active coverage found for member_id=${member_id}`);
        return {
            nextNode: "payments.error_processing_payment"
            };
    }

    // Build payment payload (exact format requested)
    const paymentPayload = JSON.stringify({
      paymentType: "CONTRIBUTION",
      phone: phoneToCharge,
      amount: Number(amount),
      accountReference: phoneToCharge,
      description: "Member Contribution via USSD"
    });

    // Send payment request
    await handleContributionPayment(member_id, paymentPayload, phoneToCharge);

    // Optionally store payment info in session
    collected.member = { self_amount: amount };

    
    // Proceed to confirmation / waiting screen
    return {
      nextNode: "payments.payment_self_exit"
    };

  } catch (error) {
    console.error("[Hook Error] processSelfContribution:", error.message);
    return {
        nextNode: "payments.error_processing_payment"
        };
  }
}
