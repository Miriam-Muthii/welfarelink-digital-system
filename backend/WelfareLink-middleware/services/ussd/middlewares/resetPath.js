// USSD session path making main.main root
export const sessionPath = function sessionPathMiddleware(req, res, next) {
    //get session and nodeId
    const session = req.session; 
    const currentNodeId = session.currentNode; // assuming you send nodeId in the request
  
    if (!session.path) session.path = [];
  
    // Reset path if main.main
    if (currentNodeId === 'main.main') {
      session.path = [];
      session.collected = {};
      session.path.push(currentNodeId);
    }
    
  
    next(); // continue to the next handler
  }
  