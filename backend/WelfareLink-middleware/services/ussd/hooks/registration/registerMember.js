import { ussdPool } from "../../../../../db/pools.js";
import { registrationPaymentPayload } from "../../utils/payloadBuilders/registrationPaymentPayload.js";
import { handlePayment } from "./handlePayment.js";


export async function registerMember(payload, session){

    //destructure the object
    const {
      fullName,
      nationalID,
      phone,
      package: packageName,
      category,
      paymentFrequency,
      agentCode
    } = payload.user;

    //Payment Payload
    const paymentPayload = registrationPaymentPayload(session);

    // check if user is a Member
    const memberCheck = await ussdPool.query(
      `
      SELECT member_code, status
      FROM members
      WHERE phone = $1

      UNION

      SELECT member_code, status
      FROM members
      WHERE national_id = $2;

      `,
      [phone, nationalID]
    );

    if (memberCheck.rows.length > 1) {
      return {
        success: false,
        code: 409,
        message: "Multiple member records detected. Please contact support."
      };
    }
    
    if (memberCheck.rows.length === 1) {
      return {
        success: false,
        code: 409,
        message: "You are already a registered member. Please select Existing Member."
      };
    }
    

    // Check if user exists
    const statusCheck = await ussdPool.query(
      `
      SELECT id, payment_status, phone
      FROM registrations
      WHERE phone = $1

      UNION

      SELECT id, payment_status, phone
      FROM registrations
      WHERE national_id = $2;
      `,
      [phone, nationalID]
    );

    if (statusCheck.rows.length > 1) {
      return {
        success: false,
        code: 409,
        message: "Multiple registrations detected. Please contact support."
      };
    }
    
    if (statusCheck.rows.length === 1) {
      const row = statusCheck.rows[0];
      const { id: registrationId, payment_status, phone: registrationPhone } = row;
    
      // Already registered & paid → MEMBER
      if (payment_status === "PAID") {
        return {
          success: false,
          code: 409,
          message: "Your registration is complete and awaiting approval. Please wait for confirmation."
        };
      }
    
      // Pending or failed → resume payment
      if (["PENDING", "FAILED"].includes(payment_status)) {
        await handlePayment(registrationId, paymentPayload, registrationPhone);

    
        return {
          success: false,
          code: 409,
          message:
            "You have a pending registration. You will receive an M-PESA STK Push for KES 200 registration fee. Enter your PIN to complete registration."
        };
      }
    }
    
    //assign the query a value and parameterize values
    const insertQuery = `
    INSERT INTO registrations
      (phone, full_name, national_id, package, category, payment_frequency, agent_code, payment_status)
    VALUES
      ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
    RETURNING *;
  `;

  //store the values in an array
  const memberDetails = [
    phone,
    fullName,
    nationalID,
    packageName,
    category,
    paymentFrequency,
    agentCode
  ];

  try {
    //Initiate to the table
    const result = await ussdPool.query(insertQuery, memberDetails);

    // Store payment reference in registrations for later reference
    const registrationId = result.rows[0]?.id;
    //Initiate Payment

    await handlePayment(registrationId, paymentPayload, phone);

    //return based on registration
    return {
      success: true,
      code: 200,
      message: "Registration received successfully.",
      registration: result.rows[0]  // inserted row info
    };
    } catch (err) {
    console.error("Error inserting registration:", err);
    return {
      success: false,
      code: 500,
      message: "Registration failed. Please try again.",
      error: err.message
    };  
  }

  }