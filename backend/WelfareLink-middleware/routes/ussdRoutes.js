import express from "express";
import bodyParser from "body-parser";
import { sessionManager } from "../services/ussd/middlewares/sessionManager.js";
import { runUSSDEngine } from "../services/ussd/ussdEngine/ussdEngine.js";
import { CONFIG } from "../../config/index.js";
import { sessionPath } from "../services/ussd/middlewares/resetPath.js";

const router = express.Router();

// Parse JSON / URL-encoded form
router.use(bodyParser.json());
router.use(bodyParser.urlencoded({ extended: false }));

/**
 * USSD callback endpoint
 * Expects POST body:
 * {
 *   phone: "+2547xxxx",
 *   text: "user input"
 * }
 */
router.get("/callback", sessionManager, sessionPath, async (req, res) => {
  try {

    const { session } = req;
    const text = req.query.INPUT || '';
    const inputs = text === "" ? [] : text.split("*");
  
    // Get current path from session or default to main menu
    const currentPath = session.path && session.path.length > 0 
      ? session.path[session.path.length - 1] 
      : "main.main";

    // Handle first dial (no input)
    let userInput = '';
    if (inputs.length > 0) {
      // If we have inputs, use the last one (most recent)
      userInput = inputs[inputs.length - 1];
      
      // If this is the first input at main menu, ignore it (menu selection)
      if (currentPath === "main.main" && inputs.length === 1) {
        userInput = "";
      }
    } 

    // Run USSD engine
    const nextNode = await runUSSDEngine(currentPath, session, userInput);

    console.log(nextNode);

    // Update session path if needed
    const nextId = nextNode.id || currentPath;
    
    if (!nextNode.end && currentPath !== nextId) {
      // Update path directly in session
      if (nextNode.replacePath) {
        session.path = [nextId];
      } else if (!session.path.includes(nextId)) {
        session.path.push(nextId);
      }
      session.currentNode = nextId;
    }
    
    // If this is the end of the flow, clear the session
    if (nextNode.end) {
      req.endSession = true;
    }

    // Prefix with CON / END
    const ussdText = nextNode.end
      ? `END ${nextNode.text}`
      : `CON ${nextNode.text}`;

    // console.log("USSD OUTPUT:", ussdText);

    // Log session in dev mode
    if (CONFIG.environment !== "production") {
      // console.log("USSD DEV SESSION:", JSON.stringify(session, null, 2));
      // console.log('Updated session path:', session.path);

    }

    // Send response
    res.set("Content-Type", "text/plain");
    res.send(ussdText);

  } catch (err) {
    console.error("USSD callback error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
