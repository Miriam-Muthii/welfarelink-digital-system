import fs from "fs";
import path from "path";

/**
 * Recursively load all JSON menu files in a directory
 * @param {string} dir - Path to menus folder
 * @param {object} menus - Accumulator object
 * @returns {object} menus
 */
export function loadMenusRecursively(dir, menus = {}) {
    const items = fs.readdirSync(dir);

    for (const item of items) {
        const fullPath = path.join(dir, item);
        const stats = fs.statSync(fullPath);

        if (stats.isDirectory()) {
            // Recurse into subfolder
            loadMenusRecursively(fullPath, menus);
        } else if (stats.isFile() && item.endsWith(".json")) {
            try {
                const name = path.basename(item, ".json");
                const contents = fs.readFileSync(fullPath, "utf8");

                if (!contents.trim()) {
                    console.warn(`Empty JSON file skipped: ${fullPath}`);
                    continue;
                }

                const json = JSON.parse(contents);

                // Inject id for each node without flattening
                Object.keys(json).forEach((key) => {
                  json[key].id = `${name}.${key}`;
                });
        
                // Keep the JSON structure under its original key
                menus[name] = json;
          
                
            } catch (err) {
                console.error(`JSON parsing error in file: ${fullPath}`);
                console.error(err.message);
                throw err;
            }
        }
    }

    return menus;
}
