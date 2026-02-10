import pkg from 'bullmq';
import { CONFIG } from '../../../config/index.js';

const redisConnection = CONFIG.redis

const { Queue } = pkg;


export const registrationQueue = new Queue("syncRegistration", { 
    connection: redisConnection });
