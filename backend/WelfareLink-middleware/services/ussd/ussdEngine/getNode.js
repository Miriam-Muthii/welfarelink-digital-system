import fs from "fs";
import path from "path";

/**
 * Loads a menu node by:
 * 1) Internal menu reference:    menuName
 * 2) External reference:         file.json#key
 *
 * This version no longer uses IDs or section.key notation.
 * Menus are loaded by their filename only.
 */
export async function getNode(ref, menus) {
    // Cache external JSON files in memory for performance
    const externalMenuCache = {};

    // Validate menu reference
    if (!ref || typeof ref !== "string") {
        throw new Error("Menu reference must be a non-empty string.");
    }

    try {
        ref = ref.trim();

        /**
         * Handle external menus: file.json#key
         * 
         */
        if (ref.includes("#")) {
            const [fileName, key] = ref.split("#").map(s => s.trim());

            if (!fileName || !key) {
                throw new Error(`Invalid external reference format: ${ref}`);
            }

            // Convert filename to absolute path in /menus
            const fullPath = path.resolve("../menus", fileName);

            // Load from cache if already read
            let externalMenus = externalMenuCache[fullPath];

            if (!externalMenus) {
                if (!fs.existsSync(fullPath)) {
                    throw new Error(`External menu file not found: ${fullPath}`);
                }

                const raw = fs.readFileSync(fullPath, "utf8").trim();
                if (!raw) {
                    throw new Error(`External menu file is empty: ${fullPath}`);
                }

                externalMenus = JSON.parse(raw);

                // Store in cache
                externalMenuCache[fullPath] = externalMenus;
            }

            if (!externalMenus[key]) {
                throw new Error(`Node "${key}" not found in external file: ${ref}`);
            }

            return externalMenus[key];
        }

        /**
         * Handle internal menu references
         * ref = "main", "registration", "loans", etc.
         * 
         */

        // Internal menu reference: "section.key"
        const [section, key] = ref.split(".").map(s => s.trim());

        if (!menus[section]) {
        throw new Error(`Menu section not found: ${section}`);
        }

        // Try to get node by key
        let node = key ? menus[section][key] : null;


        // Fallback: if key missing or node undefined, but only one node exists in section
        if (!node) {
        const keys = Object.keys(menus[section]);
        if (keys.length === 1) {
            node = menus[section][keys[0]];
        }
        }

        if (!node) {
        throw new Error(`Menu node not found: ${ref}`);
        }

        return node;



    } catch (err) {
        console.error(`getNode error for ref "${ref}":`, err.message);
        throw new Error(`Failed to load menu node: ${ref}`);
    }
}
