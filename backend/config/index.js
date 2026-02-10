import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import mpesaConfig from "./m-pesa.json" with { type: "json" };
import ussdConfig from "./ussd.json" with { type: "json" };
// import smsConfig from "./sms.json" with { type: "json" };

// Get the directory of the current file (ES module way)
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env file from the tujilinde-backend directory (parent of config directory)
dotenv.config({ path: join(__dirname, "..", ".env") });

const {
  PORT,
  NODE_ENV,
  DOMAIN,
  INTERNAL_API_KEY,
  MPESA_ENVIRONMENT,
  MPESA_SHORTCODE,
  MPESA_PASSKEY,
  MPESA_CONSUMER_KEY,
  MPESA_CONSUMER_SECRET,
  CELCOM_PARTNER_ID,
  CELCOM_API_KEY,
  CELCOM_SHORTCODE,
  REDIS_URL,
  REDIS_HOST,
  REDIS_PORT,
  REDIS_USERNAME,
  REDIS_PASSWORD,
  SESSION_ID,
  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_POOL_MAX,
  USSD_APP_USERNAME,
  USSD_APP_PASSWORD,
  WEBHOOK_DB_USERNAME,
  WEBHOOK_DB_PASSWORD,
  WORKER_DB_USERNAME,
  WORKER_DB_PASSWORD,
  ERP_BASEURL,
  ERP_TOKENKEY
} = process.env;

export const CONFIG = {
  port: Number(PORT),
  environment: NODE_ENV,
  domain: DOMAIN,
  internalApiKey: INTERNAL_API_KEY,
  mpesa: {
    env: MPESA_ENVIRONMENT,
    baseURL: mpesaConfig.mpesaURL[MPESA_ENVIRONMENT] || mpesaConfig.mpesaURL.sandbox,
    endpoints: mpesaConfig.endpoints,
    BusinessShortCode: MPESA_SHORTCODE,
    passkey: MPESA_PASSKEY,
    consumerKey: MPESA_CONSUMER_KEY,
    consumerSecret: MPESA_CONSUMER_SECRET,
  },
  ussd: {
    redis_url: REDIS_URL,
    session_id: SESSION_ID,
    registration: {
          registration_fee: ussdConfig.Registration.Registration_Fee,
          registration_ref: ussdConfig.Registration.Reference_no,
          registration_desc: ussdConfig.Registration.Description


    }

  },
  sms:{
    partner_id: CELCOM_PARTNER_ID,
    api_key: CELCOM_API_KEY,
    shortcode: CELCOM_SHORTCODE
  },

  //Redis configurations
  redis: {
    host: REDIS_HOST,
    port: Number(REDIS_PORT),
    username: REDIS_USERNAME,
    password: REDIS_PASSWORD || undefined,
    url: REDIS_URL

  },
  // sms: smsConfig //to  be  done  later

  //database configurations
  db: {
    host: DB_HOST,
    port: Number(DB_PORT),
    database: DB_NAME,
    db_pool_max: Number(DB_POOL_MAX),
    ussd: {
      username: USSD_APP_USERNAME,
      password: USSD_APP_PASSWORD
    },
    erp: {
      username: WEBHOOK_DB_USERNAME,
      password: WEBHOOK_DB_PASSWORD
    },
    worker: {
      username: WORKER_DB_USERNAME,
      password: WORKER_DB_PASSWORD
    }

  },

  bull:{
    dashboardURL: process.env.DASHBOARD_URL,
    dashboardPort: process.env.DASHBOARD_PORT
  },
  // ERP configurations
  erp: {
    baseURL: ERP_BASEURL,
    tokenKey: ERP_TOKENKEY,
  }
  
};
