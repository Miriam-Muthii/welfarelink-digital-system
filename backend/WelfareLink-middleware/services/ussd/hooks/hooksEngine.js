import { backendRegistry } from "./hooksRegistry.js";
import {backendHooks} from "./backendHooks.js";
import { payloadBuilders } from "./utils/payloadBuilders/payloadBuilders.js";

export async function runBackend(backendName, session) {
    const entry = backendRegistry[backendName];

    if (!entry) throw new Error(`Backend not found: ${backendName}`);


    const handler = backendHooks[entry.handler];

    if (!handler) throw new Error(`Handler not found: ${entry.handler}`);

    let payload = {};

    // Some backends won't need payload builder
    const builders = entry.payloadBuilders ?? [];


    for (const builderName of builders) {
        const builderFn = payloadBuilders[builderName];

        if (typeof builderFn !== "function") {
            throw new Error(`Payload builder not found or not a function: ${builderName}`);
        }

        const result = builderFn(session);
        if (result && typeof result === "object") {
          Object.assign(payload, result);
        }
    
    }

    if (entry.critical) {
        // Await if critical        
        return await handler(payload, session);
    } else {
        // Fire-and-forget for non-critical
        handler(payload, session).catch(err =>
            console.error(`Non-critical backend '${backendName}' failed`, err)
        );
        return;
    
    }
  

}

