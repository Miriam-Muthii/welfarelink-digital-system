import { response } from "express";
import sessionStore from "../../session/sessionStore.js";

// Normalize USSD input
export function normalizeInput(input) {
  return (input || "").trim();
}

// Extract label from menu text for option-based inputs
export function extractLabel(text, input) {
  const optionLine = text
    .split("\n")
    .find(line => line.trim().startsWith(input + "."));

  return optionLine
    ? optionLine.split(".").slice(1).join(".").trim()
    : input;
}

// Check if node uses option-based input (NOT wildcard)
export function isOptionNode(node) {
  return node.options && !node.options["*"];
}


//Check if node uses dynamic free text
export function isDynamicNode(node) {
  return node.options && node.options["*"];
}

// Resolve next node ID
export function resolveNextNode(node, input) {
  if (node.options["*"]) return node.options["*"]; // wildcard
  return node.options[input] || null;
}

//Save { code, label } into session
export async function saveToSession(session, key, value) {
  session.collected = session.collected || {};
  session.collected[key] = value;

  await sessionStore.update(session.phone, {
    collected: { ...session.collected }
  });
}

/**
 * Standard invalid option response
 * @param {object} node 
 * @returns 
 */
export function invalidOptionResponse(node) {
  const question = node?.text || ""; // fallback if missing
  return {
    text: `Invalid option. Please try again.\n${question}`,
    end: false
  };
}

/**
 * Standard invalid user input reponse
 * @param {string} message //validator failure message
 * @param {object} node //menu object
 * @returns 
 */
export function invalidUserInput(message, node) {
  const question = node?.text || "";
  return {
    text: `${message}\n${question}`,
    end: false
  };
}

/* * 
 * Handles cases where a USSD node has no "next" property.
 */
export function handleMissingNext(currentNodeId, req = null) {
  console.error(`USSD Flow Error: Missing "next" for node: ${currentNodeId}`);

  if (req) {
      req.endSession = true;
  }

  return {
      type: "end",
      message: "Sorry, this service is temporarily unavailable."
  };
}

/* * 
 * Handles pushing USSD inputs and options.
 */
export async function pushToSession(session, key, value) {
  if (!session.collected[key]) {
    session.collected[key] = [];
  }

  session.collected[key].push(JSON.parse(JSON.stringify(value)));
}

/**
 * Checks if node has a validator trigger
 * @param {object} node 
 * 
 */
export function hasValidator(node) {
  return !!node.validator;
}

/**
 * Checks if node has a backend trigger
 * @param {object} node 
 * 
 */
export function hasBackend(node) {
  return !!node.backend;
}

/**
 * Checks if function exists in validator Hooks
 * @param {object} node 
 * 
 */
export function validatorExists(validators, name) {
  return typeof validators[name] === "function";
}

/**
 * Checks if function exists in backend Hooks 
 * @param {object} name 
 * 
 */
export function backendExists(backendHooks, name) {
  return typeof backendHooks[name] === "function";
}

export function handleError(response, req = null) {
  const message = response.message || "An Error occured during this process, please contact support"
  if (req) {
      req.endSession = true;
  }
  return {
      type: "end",
      text: `${response.message}\n`,
      end: true
  };
}


/**
 * Format a custom "YYYY-MM-01" format
 */
export function getCurrentPeriodMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
}


