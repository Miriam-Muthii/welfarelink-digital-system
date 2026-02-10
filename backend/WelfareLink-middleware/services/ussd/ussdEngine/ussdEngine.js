import path from "path";
import { fileURLToPath } from "url";
import { loadMenusRecursively } from "./menuLoader.js";
import { getNode } from "./getNode.js";
import { renderNode } from "./renderNode.js";
import { processInput } from "./processInput.js";

// Find location of ussdEngine
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load all menus
const menuPath = path.resolve(__dirname, "../menus");
const menus = loadMenusRecursively(menuPath);

console.log("USSD Menus Loaded.");

// The USSD Engine
export async function runUSSDEngine(initialNodeId, session, userInput = "") {
  try {
    // Get current node using section/key path or external file reference
    const currentNode = await getNode(initialNodeId, menus);

    console.log(session);

    let nextNode;

    if (userInput) {
      // Process parent/current node
      nextNode = await processInput(userInput, currentNode, session, menus);

      // If the resolved node is a backend node, run it immediately
      while (nextNode?.type === "backend_process") {
        console.log("Running backend node:", nextNode.id);
        nextNode = await processInput("", nextNode, session, menus);
      }
    } else {
      nextNode = currentNode;
    }


    // When user submits input, process and move to next node
    // const nextNode = userInput
    //   ? await processInput(userInput, currentNode, session, menus)
    //   : currentNode;


    // Render output text to user
    const rendered = renderNode(nextNode, session);


    return {
      text: rendered.text,
      end: rendered.end,
      id: nextNode.id
    };

  } catch (err) {
    console.error("Engine failed:", err);
    return {
      text: "Sorry, an error occurred. Please try again later.",
      end: true,
      id: null
    };
  }
}
