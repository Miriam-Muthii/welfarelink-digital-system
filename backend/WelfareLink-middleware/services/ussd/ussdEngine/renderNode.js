/**
 * Helper function that converts a USSD “node” 
 * into the actual text response 
 * that will be sent to the user
 * node - Current Menu Step
 * session - Current User Session
 * @param {object} node 
 * @param {object} session 
 * @returns 
 */

export function renderNode(node, session = {}) {
  let text = node.text || "";

  // Helper:  safely read nested values (i.e collected.name.first)
  const resolvePath = (obj, path) => {
    return path.split(".").reduce((acc, key) => {
      //Iterate Level at a time
      return acc && acc[key] !== undefined ? acc[key] : null;
    }, obj);
  };

  
  /**
   * @param {string} _ //full matched string i.e {{collected.name}}
   * @param {string} match // string inside matched string i.e collected.name
   * Replace all {{variable}} with value
   */
  text = text.replace(/{{\s*([^}]+)\s*}}/g, (_, match) => {
    //get variable and return
    const value = resolvePath(session, match.trim());
    return value !== null && value !== undefined ? value : "";
  });

  return {
    text: text,
    end: !!node.end
  };

}
