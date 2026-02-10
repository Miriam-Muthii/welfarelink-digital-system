import express from 'express';
import bodyParser from 'body-parser';
import ussdRoutes from './routes/ussdRoutes.js';
import smsRoutes from './routes/smsRoutes.js';
import mpesaRoutes from './routes/mpesaRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js'
import { CONFIG } from '../config/index.js';
import { closePools } from '../db/pools.js';
import sessionStore from './services/ussd/session/sessionStore.js';
import { routeNotFound, routeErrorHandler } from './middleware/routeErrorHandler.js';
import { apiErrorHandler } from './middleware/apiErrorHandler.js';

const app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log("Incoming request:", req.method, req.url);
  next();
});



// routes
app.use('/api/v1/mpesa', mpesaRoutes);
app.use('/api/v1/sms', smsRoutes);
app.use('/api/v1/ussd', ussdRoutes);
app.use('/api/v1/webhook', webhookRoutes);

//handle API return errors
app.use(apiErrorHandler);

//not found routes
app.use(routeNotFound);

//handle ROUTE errors
app.use(routeErrorHandler);



// healthcheck
// app.get('/', (req, res) => res.send('WelfareLink Middleware Running OK'));

const PORT = CONFIG.port;
const server = app.listen(PORT, () => console.log(`Middleware running on port ${PORT}`));

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down middleware...`);
  server.close(async () => {
    try {
      await closePools();
      if (sessionStore.shutdown) {
        await sessionStore.shutdown();
      }
      console.log("Graceful shutdown complete.");
      process.exit(0);
    } catch (err) {
      console.error("Error during shutdown", err);
      process.exit(1);
    }
  });
}

["SIGTERM", "SIGINT"].forEach((signal) => {
  process.on(signal, () => shutdown(signal));
});
