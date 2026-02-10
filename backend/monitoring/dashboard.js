import express from "express";
import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";
import { CONFIG } from "../config/index.js";

import { registrationQueue } from "../WelfareLink-worker/src/queues/registration.queue.js";
import { paymentsQueue } from "../WelfareLink-worker/src/queues/payments.queue.js";
import { confirmPaymentQueue } from "../WelfareLink-worker/src/queues/confirmPayment.queue.js";
import { erpToLocalUpdatesQueue } from "../WelfareLink-worker/src/queues/erpToLocalUpdates.queue.js";

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath("/monitor/queues");

createBullBoard({
  queues: [
    new BullMQAdapter(registrationQueue),
    new BullMQAdapter(paymentsQueue),
    new BullMQAdapter(confirmPaymentQueue),
    new BullMQAdapter(erpToLocalUpdatesQueue)
  ],
  serverAdapter,
});

const app = express();


app.use("/monitor/queues", serverAdapter.getRouter());


const port = CONFIG.bull.dashboardPort;
const url = CONFIG.bull.dashboardURL;
app.listen(port, () => {
  console.log(`Dashboard running at ${url}${port}/monitor/queues`);
});