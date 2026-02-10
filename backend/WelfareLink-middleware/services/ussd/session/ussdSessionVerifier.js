import { defaultSession } from "./defaultSession.js";
import sessionStore from "./sessionStore.js";

/** 
 * Verify Session
 * Called at the start of every request.
 * Ensures dialing again starts a fresh session.
 */

export async function verifySession(phoneNumber, incomingSessionId, ttl = 300) {
    const ttlSeconds = Number(ttl) || 300;
    const storedSession = await sessionStore.get(phoneNumber);
    const newId = incomingSessionId || null;

    const now = Date.now();
    const maxSessionAge = 5 * 60 * 1000; // 5 minutes

    const createFreshSession = (sessionId) => ({
        ...defaultSession,
        msisdn: phoneNumber,
        lastSessionId: sessionId,
        path: ["main.main"],      // force home
        firstDial: true,
        createdAt: now,
        lastSeenAt: now
    });

    // First dial (no SESSIONID)
    if (!newId) {
        const session = createFreshSession(null);
        await sessionStore.set(phoneNumber, session, ttlSeconds);
        return session;
    }

    // No stored session
    if (!storedSession) {
        const session = createFreshSession(newId);
        await sessionStore.set(phoneNumber, session, ttlSeconds);
        return session;
    }

    // Session too old or SESSIONID changed
    const sessionAge = now - (storedSession.createdAt || 0);

    if (
        sessionAge > maxSessionAge ||
        storedSession.lastSessionId !== newId
    ) {
        const session = createFreshSession(newId);
        return session;
    }

    // Valid ongoing session
    return {
        ...defaultSession,
        ...storedSession,
        firstDial: false,
        lastSeenAt: now
    };
}

