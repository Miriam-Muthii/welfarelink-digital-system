export function resetSession(session) {
    session.path = [];
    session.collected = {};
    session.retryCounts = {};
    session.expectingInput = null;
    session.currentScope = null;
    session.currentNode = null;
  
    return session;
  }
  