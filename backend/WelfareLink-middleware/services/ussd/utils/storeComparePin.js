import { validatePin } from "../validators/inputValidators.js";

//Store the pin on first input
export function store_pin_entry(session, userInput) {
    // Validate first
    validatePin(userInput);

    // Save temporarily in session
    session.tempPin = userInput;
}

//Compare the previously stored pin and current Input
export function check_matching_pin(session, userInput) {
    validatePin(userInput);

    if (session.tempPin === userInput) {
        // Save PIN permanently in ERP(Function to be defined later)
        savePinToERP(session.phone, userInput);

        return { match: true };
    }

    return { match: false };
}
