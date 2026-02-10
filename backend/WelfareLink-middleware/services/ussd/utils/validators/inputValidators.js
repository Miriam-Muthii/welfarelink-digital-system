import { ussdPool } from "../../../../../db/pools.js";
/**
 * Validate National ID (Kenya) by limiting it to
 * Accepts ONLY 7 or 12 digits
 */
export function validateNationalID(id) {
    id = id.trim();
    if (!/^\d{7,12}$/.test(id)) {
      throw new Error("Invalid National ID. Must be 7 or 8 digits.");
    }
    return id;
  }
  
  /**
 * Validate Kenyan phone numbers including new 011 numbers.
 * Acceptable formats:
 *  - 07XXXXXXXX
 *  - 011XXXXXXX
 *  - +2547XXXXXXXX
 *  - +25411XXXXXXX
 *  - 2547XXXXXXXX
 *  - 25411XXXXXXX
 */
export function validatePhoneNumber(phone) {
  phone = phone.replace(/\s+/g, ""); // remove spaces

  const regex = /^(?:\+254|254|0)?(7\d{8}|11\d{7})$/;

  if (!regex.test(phone)) {
    throw new Error("Invalid phone number.");
  }

  return normalizePhone(phone);
}

/**
 * Normalize any acceptable Kenyan phone number format to:
 * +2547XXXXXXXX or +25411XXXXXXX
 */
export function normalizePhone(phone) {
  phone = phone.replace(/\s+/g, "");

  if (phone.startsWith("+254")) return phone;
  if (phone.startsWith("254")) return "+" + phone;
  if (phone.startsWith("0")) return "+254" + phone.substring(1);
  if (phone.startsWith("7") || phone.startsWith("11")) return "+254" + phone;

  throw new Error("Invalid phone number format.");
}

  
  /**
   * This function will validate member full name
   * The standard requirements:
   * 1. Must contain letters + spaces only
   * 2. Minimum 3 characters
   */
  export function validateName(name) {
    name = name.trim();
    if (!/^[A-Za-z\s]{3,}$/.test(name)) {
      throw new Error("Invalid name. Letters and spaces only.");
    }
    return name;
  }

  /**
   * This function will validate member pin entry
   * The standard requirements:
   * 1. Must contain only numbers
   * 2. Minimum 4-5 numbers
   */ 

  export function validatePin(pin) {
    pin = pin.trim();
    if (!/^\d{4,6}$/.test(pin)) {
      throw new Error("Invalid PIN. Must be 4–6 digits.");
    }
    return pin;
  }

  /**
   * This checks if the agent code is:
   * 1. In the right formating i.e TC-001
   * 2. It's decimal value is between 1-1000 i.e the segment for Agents
   * 3. Accepted agents code are between TC-001 and TC-00RS (i.e in decimal: 1- 1000)
   * @param {string} code 
   * @returns 
   */
  export async function validateAgentCode(code) {
    if (!code || typeof code !== "string") {
      throw new Error( "Invalid agent code format.")
    }
  
    const normalized = code.trim().toUpperCase();
  
    // Must match TA-XXXX where X is Base36
    const regex = /^TA-[0-9A-Z]{4}$/;
    if (!regex.test(normalized)) {
      throw new Error("Agent code must be in format TA-0001.")
    }

    try {
      const result = await ussdPool.query(
        `SELECT id FROM agents 
         WHERE agent_code = $1 AND status = 'ACTIVE'`,
        [normalized] // Pass the normalized code
      );
  
      // get the data, .rowCount for the count
      if (result.rowCount > 0) {
        return  normalized; // Accessing the 'id' from the first row
      } else {
        // 
        throw new Error("No Active Agent exists with that code.");
      }
    } catch (dbError) {
      // Catch database connection issues specifically
      console.error("Database error during validation:", dbError.message);
      throw dbError; 
    }
  }

/**
 * Validate that input contains only digits (0–9)
 * @param {any} value - User input (usually string)
 * @returns {number} validated integer
 * @throws {Error} if invalid
 */
export function validateInt(value) {
  if (value === null || value === undefined) {
    throw new Error("Invalid input. Numbers only.");
  }

  const str = String(value).trim();

  // Only digits 0–9
  if (!/^\d+$/.test(str)) {
    throw new Error("Invalid input. Please enter numbers only.");
  }

  return Number(str);
}

  