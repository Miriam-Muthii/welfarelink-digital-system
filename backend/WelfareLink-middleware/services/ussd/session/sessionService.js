import sessionStore from "./sessionStore.js";

// Define default session structure inline to avoid circular dependencies
const defaultSession = {
  path: [],
  collected: {},
  retryCounts: {},
  expectingInput: null,
  currentScope: null,
  currentNode: null,
  lastSessionId: null
};

/**
 * Centralized service for all session operations
 */

// Debug logging helper
function logSessionChange(phone, field, oldVal, newVal) {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[Session] ${phone} ${field}:`, { from: oldVal, to: newVal });
  }
}

// Validate session structure
function validateSession(session) {
  if (!session || typeof session !== 'object') {
    throw new Error('Invalid session: must be an object');
  }
  
  if (!session.path || !Array.isArray(session.path)) {
    throw new Error('Invalid session: missing or invalid path');
  }
  
  if (!session.msisdn) {
    throw new Error('Invalid session: missing msisdn');
  }
  
  return true;
}

/**
 * Get or create a session
 */
export async function getOrCreateSession(phone, sessionId = null) {
  const now = Date.now();
  const existing = await sessionStore.get(phone);
  
  if (existing) {
    // Validate existing session
    try {
      validateSession(existing);
      return existing;
    } catch (err) {
      console.warn(`Invalid session for ${phone}, creating new one:`, err.message);
    }
  }
  
  // Create new session
  const newSession = {
    ...defaultSession,
    msisdn: phone,
    lastSessionId: sessionId,
    path: ["main.main"],
    firstDial: true,
    createdAt: now,
    lastUpdated: now
  };
  
  await sessionStore.set(phone, newSession);
  return newSession;
}

/**
 * Update session with new values
 */
export async function updateSession(phone, updates) {
  const session = await sessionStore.get(phone) || { ...defaultSession, msisdn: phone };
  
  // Log changes for debugging
  Object.entries(updates).forEach(([key, value]) => {
    if (JSON.stringify(session[key]) !== JSON.stringify(value)) {
      logSessionChange(phone, key, session[key], value);
    }
  });
  
  const updated = { 
    ...session, 
    ...updates, 
    lastUpdated: Date.now() 
  };
  
  await sessionStore.set(phone, updated);
  return updated;
}

/**
 * Update session path immutably
 */
export async function updateSessionPath(phone, newPath, replace = false) {
  const session = await getOrCreateSession(phone);
  
  const updatedPath = replace 
    ? [newPath]
    : [...session.path, newPath];
    
  return updateSession(phone, { 
    path: updatedPath,
    currentNode: newPath
  });
}

/**
 * Add data to session.collected
 */
export async function addToCollected(phone, key, value) {
  const session = await getOrCreateSession(phone);
  const collected = { ...(session.collected || {}) };
  
  collected[key] = value;
  
  return updateSession(phone, { 
    collected,
    lastInput: { key, value, timestamp: Date.now() }
  });
}

/**
 * Clear session data
 */
export async function clearSession(phone) {
  await sessionStore.delete(phone);
  return getOrCreateSession(phone); // Return fresh session
}

export default {
  getOrCreateSession,
  updateSession,
  updateSessionPath,
  addToCollected,
  clearSession
};
