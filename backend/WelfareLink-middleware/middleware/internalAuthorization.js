import { CONFIG } from "../../config/index.js";

export function internalApiKeyAuth(req, res, next) {
    const clientKey = req.headers['x-api-key'];
  
    if (!clientKey || clientKey !== CONFIG.internalApiKey) {
      return res.status(401).json({
        success: false,
        message: "Request is not Unauthorized or are using Invalid API Key",
      });
    }
  
    next();
  }
  