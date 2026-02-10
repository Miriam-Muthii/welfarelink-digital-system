import { normalizePhone } from "../validators/inputValidators.js";

export function buildRegistrationPayload(session) {
    const collected = session.collected || {};

    // Registration type code "1" = self, "2" = another member
    const flowType = collected['registration.registration_type']?.code; 
  
    // Determine phone
    let phone;
    if (flowType === "1") {
      // Self registration uses session.msisdn
      phone = normalizePhone(session.msisdn);
    } else if (flowType === "2") {
      // Registering another member, use provided phoneNumber if available
      const phoneNode = collected.phoneNumber;
      phone = phoneNode?.label ? normalizePhone(phoneNode.label) : session.msisdn;
    } else {
      phone = session.msisdn;
    }
  
    // Get Agent info registered
    let agentCode;
    const agentNode = collected['registration.agent_check'];

    if (agentNode?.code === "1") {
      // Only if agent check was "Yes"
      const agentCodeNode = collected.agentCode;
      if (agentCodeNode?.label) {
        agentCode = agentCodeNode.label;
      }
    }
  
    // Build payload
    const payload = {
      fullName: collected.fullName?.label || null,
      nationalID: collected.nationalID?.label || null,
      phone,
      package: collected['registration.choose_package']?.label || null,
      category: collected['registration.category_class']?.label || null,
      paymentFrequency: collected['registration.payment_frequency']?.label || null,
    };
  
    if (agentCode) payload.agentCode = agentCode;

    console.log("Returned Payload", payload)
  
    return ({user: payload});
  }
  
  