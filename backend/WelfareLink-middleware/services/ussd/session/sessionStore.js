import Redis from "redis";
import { CONFIG } from "../../../../config/index.js";
import {defaultSession} from "./defaultSession.js"

const redisUrl = CONFIG.ussd.redis_url || CONFIG.redis.url;

const client = Redis.createClient({
  url: redisUrl
});

client.on("error", (err) => console.error("Redis Client Error", err));

await client.connect();

const prefix = "ussd:";
const key = (phone) => `${prefix}${phone}`;


export default {
  
  /**Get Method
   * this method to loads session
   **/

  get: async (phoneNumber) => {
    try {
      const data = await client.get(key(phoneNumber));
      if (!data) return null;
      return JSON.parse(data);
    } catch (err) {
      console.error(`Failed to get session for ${phoneNumber}:`, err);
      return null;
    }
  },  

  /**
   * Set Method
   * Saves the updated session
   * @param {string} phoneNumber //key
   * @param {object} session //session
   * @param {number} ttl  //Time to live
   */

  set: async (phoneNumber, session, ttl = 300) => {
    await client.set(key(phoneNumber), JSON.stringify(session), { EX: ttl });

  },

  /**
   * Update Method
   * Loads existing session, 
   * partially updates it, 
   * saves it and 
   * returns the updated verison.
   * @param {string} phoneNumber 
   * @param {JSON} updates 
   * @param {number} ttl 
   * @returns 
   */

  update: async (phoneNumber, updates, ttl = 300) => {
    //load session
    let session = await client.get(key(phoneNumber));
    
    //Parse if existing, Other' Create a new one.
     session = session ? JSON.parse(session) : { ...defaultSession };
    
    //Merge with new entries
    const updatedSession = { ...session, ...updates };

    //Set the update session as current
    await client.set(key(phoneNumber), JSON.stringify(updatedSession), { EX: ttl });
    return updatedSession;
  },

  /**
   * delete method
   * Deletes the existing session for that number
   * @param {string} phoneNumber 
   */

  delete: async (phoneNumber) => {
    await client.del(key(phoneNumber));
    console.log(`Session deleted for ${phoneNumber}`);
  },

  /**
   * Close Redis connection for graceful shutdowns
   */
  shutdown: async () => {
    await client.quit();
  }
};
