import express from "express";
import { webhookActions } from "../services/webhooks/index.js";
import { internalApiKeyAuth } from "../middleware/internalAuthorization.js";

const router = express.Router();

router.post("/", internalApiKeyAuth, async (req, res, next) => {

    try {
        const { action, payload } = req.body;

        if (!action || !payload) {
            return res.status(400).json({ error: "Payload must have `action` and `payload` fields." });
        }

        const serviceFn = webhookActions[action];

        if (!serviceFn) {
            return res.status(400).json({ error: `Unknown action: ${action}` });
        }

        await serviceFn(payload);

        res.status(200).json({ success: true });
    } catch (error) {
        console.error("Webhook engine error:", error);

        next(error);  
    
    }
});

export default router;
