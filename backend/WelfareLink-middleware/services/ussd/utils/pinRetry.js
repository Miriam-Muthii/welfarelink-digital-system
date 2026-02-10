// middleware/pinRetryMiddleware.js

/**
 * Middleware to handle PIN retries for a USSD session
 * @param {object} session - USSD session object
 * @param {number} maxAttempts - Maximum allowed attempts (default: 3)
 * @returns {object} { allowed: boolean, remaining: number }
 */
export function handlePinRetry(session, maxAttempts = 3) {
    // Initialize retries counter if not set
    if (!session.pinRetries) {
      session.pinRetries = 0;
    }
  
    // Increment retry count
    session.pinRetries += 1;
  
    // Check if max attempts reached
    if (session.pinRetries >= maxAttempts) {
      return { allowed: false, remaining: 0 };
    }
  
    // Return remaining attempts
    return { allowed: true, remaining: maxAttempts - session.pinRetries };
  }
  
  /**
   * Reset PIN retry counter for a session
   * Call this after successful PIN entry
   */
  export function resetPinRetry(session) {
    session.pinRetries = 0;
  }
  