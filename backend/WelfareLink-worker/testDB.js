import { ussdPool, workerPool, erpPool } from "./src/db/pools.js";

import { CONFIG } from "./config/index.js";


// Self-test method
export async function testDBConnections() {
    try {
      await ussdPool.query("SELECT current_user, NOW()");
      await workerPool.query("SELECT current_user, NOW()");
      await erpPool.query("SELECT current_user, NOW()");
      console.log("✔ All DB pools OK", "Port", CONFIG.port );
      
    } catch (err) {
      console.error("❌ DB Pool Error:", err,  "Port", CONFIG.port);
    }
}

testDBConnections();
  