import {
    validatePhoneNumber, 
    validateName, 
    validateNationalID, 
    validatePin,
    validateAgentCode,
    validateInt } from "../../../utils/validators/inputValidators.js";
    
    export const validators = {
        validateNationalID: (input) => {
            try {
                return { ok: true, value: validateNationalID(input) };
            } catch (err) {
                return { ok: false, message: err.message };
            }
        },
    
        validatePhoneNumber: (input) => {
            try {
                return { ok: true, value: validatePhoneNumber(input) };
            } catch (err) {
                return { ok: false, message: err.message };
            }
        },
    
        validateFullName: (input) => {
            try {
                return { ok: true, value: validateName(input) };
            } catch (err) {
                return { ok: false, message: err.message };
            }
        },
    
        validatePin: (input) => {
            try {
                return { ok: true, value: validatePin(input) };
            } catch (err) {
                return { ok: false, message: err.message };
            }
        },
        validateAgentCode: async (input) => {
            try {
                return { ok: true, value: await validateAgentCode(input) };
            } catch (err) {
                return { ok: false, message: err.message };
            }
        },
        validateInt: async (input) => {
            try {
                return { ok: true, value: await validateInt(input) };
            } catch (error) {
                return { ok: false, message: err.message };
            }
        }
    };
    