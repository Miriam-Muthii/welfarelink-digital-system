import { CONFIG } from "../config/index.js";
import { createPool } from "./initDB.js";


// USSD API – Most traffic
export const ussdPool = createPool({
    user: CONFIG.db.ussd.username,
    password: CONFIG.db.ussd.password,
    max: 15,
  });
  
  // Worker – Payment polling, ERP sync
  export const workerPool = createPool({
    user: CONFIG.db.worker.username,
    password: CONFIG.db.worker.password,
    max: 10,
  });
  
  // ERP webhook – very low traffic
  export const erpPool = createPool({
    user: CONFIG.db.erp.username,
    password: CONFIG.db.erp.password,
    max: 5,
  });

export async function closePools() {
    const pools = [ussdPool, workerPool, erpPool];
    await Promise.all(
        pools.map(async (pool) => {
            try {
                await pool.end();
            } catch (err) {
                console.error("Error closing DB pool", err);
            }
        })
    );
}