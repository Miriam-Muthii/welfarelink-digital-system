import pkg from 'bullmq';
import { CONFIG } from '../../../config/index.js';


const { Queue } = pkg;
const redisConnection = CONFIG.redis;

export const erpToLocalUpdatesQueue = new Queue("erpToLocalUpdates", { 
    connection: redisConnection });
