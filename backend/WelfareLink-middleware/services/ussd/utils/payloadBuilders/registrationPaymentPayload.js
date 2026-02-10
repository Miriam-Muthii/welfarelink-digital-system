import { CONFIG } from "../../../../../config/index.js";


export function registrationPaymentPayload(session) {

  const flowType = session.currentScope;
  const registration_amount = CONFIG.ussd.registration.registration_fee;
  const registration_desc = CONFIG.ussd.registration.registration_desc;
  const registration_ref = CONFIG.ussd.registration.registration_ref;

  //USSD FEEDBACK Request we send all payments to the dialing number
  /**
  let phoneToCharge;

  // Handle registration flow first
  if (flowType === 'registration') {
    const collected = session.collected || {};

    const registrationNode = collected['registration.registration_type'];
    const agentCheckNode = collected['registration.agent_check'];

    
    // Determine phone to charge based on registration selection
      if(registrationNode?.code === '1'){
        phoneToCharge = session.msisdn
      } else if(registrationNode?.code === '2'){
        phoneToCharge = collected.phoneNumber?.label
      }

    // console.log('Registration flow: ', { registrationNode, agentCheckNode });
  } 
  // Handle contribution payment flow
  else if (flowType === 'payment') {
    //to be handled later
  } 
  else {
    //Default fallback
    phoneToCharge = session.msisdn;
  }

  **/

  const phoneToCharge = session.msisdn;



  const paymentPayload = JSON.stringify({
    paymentType: flowType,
    phone: phoneToCharge,
    amount: Number(registration_amount),
    accountReference: phoneToCharge,
    description: registration_desc
});

  //return payload
  return (paymentPayload);
}
