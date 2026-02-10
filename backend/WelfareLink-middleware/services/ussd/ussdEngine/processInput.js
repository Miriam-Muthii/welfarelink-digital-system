import { getNode } from "./getNode.js";
import {validators} from "../hooks/utils/validators/validateHook.js"
import { backendHooks } from "../hooks/backendHooks.js";
import { defaultSession } from "../session/defaultSession.js";
import { runBackend } from "../hooks/hooksEngine.js";
// import { normalizeInput } from "./helpers/inputHelpers.js";
/**
 * Processes user input and returns the next node
 * Stores:
 * code - field identifier
 * label - user input / option label in session
 */

import {
  normalizeInput,
  extractLabel,
  isOptionNode,
  resolveNextNode,
  saveToSession,
  pushToSession,
  handleError,
  invalidOptionResponse,
  handleMissingNext,
  validatorExists,
  hasBackend,
  invalidUserInput,
  hasValidator,
  backendExists
} from "./helpers/engineHelpers.js";

/**
 * Processes user input and returns the next node
 */
export async function processInput(input, currentNode, session, menus) {
  
  if (currentNode.end) return currentNode;

  // Initialize session if needed
  if (!session || typeof session !== 'object') {
    throw new Error('Invalid session: must be an object');
  }
  
  // Ensure required session properties exist
  session = {
    ...defaultSession,
    ...session,
    collected: session.collected || {},
    path: Array.isArray(session.path) ? [...session.path] : [],
    retryCounts: session.retryCounts || {}
  };

  //normalize input
  input = normalizeInput(input);

  // Update current node and scope directly on the session
  session.currentNode = currentNode.id;
  session.currentScope = currentNode.scope;

  //track user paths 
  // session.path.push(session.currentNode);

  let nextNodeId;
  let value;

//Node runs background processes
  if (currentNode.type === "backend_process") {

    console.log("Backend process running...")

    // Prevent re-running on reload
    session.__entered = session.__entered || [];

    if (!session.__entered.includes(currentNode.id)) {
      session.__entered.push(currentNode.id);

      const backendList = Array.isArray(currentNode.backend)
        ? currentNode.backend
        : [currentNode.backend];

      for (const name of backendList || []) {
        if (backendExists(backendHooks, name)) {
          const res = await runBackend(name, session);
          console.log(res);

          // Backend decides next node
          if (res?.nextNode) {
            return await getNode(res.nextNode, menus);
          }

          // Backend blocks flow
          if (res?.success === false) {
            return handleError(res);
          }
        }
      }
    }

    // Fallback incase backend never render
    return {
      text: "Sorry, we couldn’t process your request at the moment. Please call 0706833363 or Try again.",
      end: true
    };
  }
  // Users has options
  else if (isOptionNode(currentNode)) {

    nextNodeId = resolveNextNode(currentNode, input);

    if (!nextNodeId) return invalidOptionResponse(currentNode);

      // Track user selection
      const label = extractLabel(currentNode.text, input);
      value = { code: input, label };
      
      // Save to session directly
      session.collected = session.collected || {};
      session.collected[currentNode.id] = { ...value, timestamp: Date.now() };

      //check for BACKEND TRIGGER
      if(hasBackend(currentNode) && input !== "0"){


          const backendName = currentNode.backend;

          const backendList = Array.isArray(backendName) ? backendName : [backendName];

          for (const name of backendList) {

            //Check for with Backend Engine

            if(backendExists(backendHooks, name)){

              try {
                //Share this backend
                const backendResponse = await runBackend(name, session);
                console.log(backendResponse);

                const backendNext = backendResponse?.nextNode;

                if (backendNext) {
                  nextNodeId = backendNext;
                }

                if (backendResponse?.success === false) {
                  return handleError(backendResponse);
                }

              } catch (err) {
                // Handle unexpected exceptions
                console.error(`Error running backend '${name}':`, err);
                return handleError({
                  success: false,
                  code: 500,
                  message: "An unexpected error occurred while processing your request.",
                  error: err.message
                });
              }
    
            }  else {
              console.log(`Backend handler not found: ${name}`);
          }
        }

      }
 
  } // Option where users enter free text
    else if (currentNode.input ) {


      //check for VALIDATION and handle it
      if (hasValidator(currentNode)) {

            const validatorName = currentNode.validator;

            //check validation
            if (validatorName && validatorExists(validators, validatorName)) {
          
              // Call the validator
              try {

                const validatorFn = validators[validatorName];

                let result = await validatorFn(input);

                // Check result

                if (!result.ok) {
                  return invalidUserInput(result.message, currentNode)
                }
                
                // Replace input with cleaned value
                input = result.value;

              } catch (err) {
                return invalidUserInput(err.message, currentNode)
              }
            }
      }

      // Save input to session directly
      value = { code: currentNode.input, label: input };
      session.collected = session.collected || {};
      session.collected[currentNode.input] = { ...value, timestamp: Date.now() };

      // Trigger backend if exists
      if (hasBackend(currentNode)) {
        const backendList = Array.isArray(currentNode.backend)
            ? currentNode.backend
            : [currentNode.backend];
        //Loop through the triggers
        for (const name of backendList) {
            if (backendExists(backendHooks, name)) {
                try {
                  const backendResponse = await runBackend(name, session);

                  const backendNext = backendResponse?.nextNode;
                  if (backendNext) {
                    const forcedNode = await getNode(backendNext, menus);
                    return { ...forcedNode };
                  }

                  if (backendResponse?.success === false) {
                    return handleError(backendResponse);
                  }

                } catch (err) {
                    console.log("Backend error:", err);
                }
            } else {
                console.log(`Backend handler not found: ${name}`);
            }
        }
      }
          
      //handle missing next
      if (!currentNode.next) {
        return handleMissingNext(session.currentNode, req);
      }
      
      nextNodeId = currentNode.next;
      
    } else{
      return invalidOptionResponse(currentNode);
    }

  // console.log("Session", session)

  // Load the next node
  let nextNode;
  try {
    nextNode = nextNodeId ? await getNode(nextNodeId, menus) : null;
    // console.log(nextNode);
  } catch (err) {
    console.error("Failed to load next node:", err);
    return { text: "Sorry, an error occurred. Try again later.", end: true };
  }

  return {
    ...nextNode
  };
}
