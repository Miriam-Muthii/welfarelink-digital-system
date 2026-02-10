import { normalizePhone } from "../utils/validators/inputValidators.js";
import sessionStore from "../session/sessionStore.js";

// Define default session structure inline
const defaultSession = {
  path: ["main.main"],
  collected: {},
  retryCounts: {},
  expectingInput: null,
  currentScope: null,
  currentNode: null,
  lastSessionId: null,
  firstDial: true,
  createdAt: Date.now(),
  lastUpdated: Date.now()
};

/**
 * Session Manager Middleware
 * Handles session initialization and cleanup for USSD requests
 */
export const sessionManager = async (req, res, next) => {
  try {
    // Extract request data
    const msisdn = req.query.MSISDN || req.body.MSISDN;
    const sessionId = req.query.SESSIONID || req.body.SESSIONID;
    const input = req.query.INPUT || '';

    // Normalize and validate phone
    const phone = normalizePhone(msisdn);
    if (!phone) {
      console.error('Invalid phone number:', msisdn);
      return res.status(400).send("Invalid phone number");
    }

    // Get or create session
    let session = await sessionStore.get(phone);
    
    // Create new session if none exists or if session ID changed
    if (!session || (sessionId && session.lastSessionId !== sessionId)) {
      session = {
        ...defaultSession,
        msisdn: phone,
        lastSessionId: sessionId,
        createdAt: Date.now()
      };
      await sessionStore.set(phone, session);
    }
    
    // Handle first dial (no input)
    if (!input && (!session.path || session.path.length === 0)) {
      session.path = ["main.main"];
      session.firstDial = true;
      session.lastInput = null;
      await sessionStore.set(phone, session);
    }
    
    req.session = session;
    req.phone = phone;

    // Log session state for debugging
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Session] ${phone} state:`, {
        path: req.session.path,
        currentNode: req.session.currentNode,
        firstDial: req.session.firstDial,
        input: input || '(none)'
      });
    }

    // Handle session cleanup on response finish
    res.on("finish", async () => {
      try {
        if (req.endSession) {
          await sessionStore.delete(phone);
          console.log(`[Session] Cleared session for ${phone}`);
        } else if (req.session) {
          // Update session with minimal data
          const updatedSession = {
            ...req.session,
            firstDial: false, // No longer first dial after first interaction
            lastUpdated: Date.now()
          };
          
          // Remove any sensitive data before saving
          delete updatedSession.sensitiveData;
          
          await sessionStore.set(phone, updatedSession);
        }
      } catch (err) {
        console.error(`[Session] Error saving session for ${phone}:`, err);
      }
    });

    next();
  } catch (err) {
    console.error("Session middleware error:", err);
    res.status(500).send("An error occurred. Please try again.");
  }
};
