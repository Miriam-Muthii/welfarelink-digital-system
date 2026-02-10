import { defaultSession } from "./defaultSession.js";
export function createSession(msisdn, sessionId = null) {
    return {

        ...defaultSession,
        msisdn,
        lastSessionId: sessionId
    };
  }
  