import axios from 'axios';
import { CONFIG } from '../../../../config/index.js';

const url = `${CONFIG.mpesa.baseURL}${CONFIG.mpesa.endpoints.oauth}`;
const auth = Buffer.from(`${CONFIG.mpesa.consumerKey}:${CONFIG.mpesa.consumerSecret}`).toString('base64');

export async function authToken(req, res, next) { 
    try {
        const result = await axios.get(url, {
            headers: {
                Authorization: `Basic ${auth}`,
            },
        });

        req.authData = result.data;

        next();
        
    } catch (error) {
        console.error('Authentication Error:', error);

        if (axios.isAxiosError(error)) {
            if (error.response && error.response.status === 400) {
                return res.status(400).json({ error: "Request Failed: Invalid Authentication Details", details: error.message });
            } else {
                return res.status(500).json({ error: "Error fetching data", details: error.message });
            }
        } else {
            return res.status(500).json({ error: "Internal Server Error", details: error.message });
        }
    }
}
