import pg from "pg";
import { CONFIG } from "../config/index.js";

const { Pool } = pg;

// Build pool with nice defaults
export function createPool({ user, password, max }) {
  return new Pool({
    user,
    password,
    host: CONFIG.db.host,
    database: CONFIG.db.database,
    port: CONFIG.db.port || 5432,
    max,                    // Maximum connections
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 2000,
  });
}