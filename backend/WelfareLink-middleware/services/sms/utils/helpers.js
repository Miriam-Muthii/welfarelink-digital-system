/**
 * Replace all {{ placeholders }} in a template string with corresponding values from data object
 * @param {string} template - The message template
 * @param {Object} data - Object containing key-value pairs to replace
 * @returns {string}
 */
export function mergeMessage(message, data) {
    return message.replace(/{{\s*(\w+)\s*}}/g, (_, key) => {
      return data[key] !== undefined ? data[key] : "";
    });
  }
  