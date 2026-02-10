# WelfareLink Digital System

The WelfareLink Digital System is a centralized digital platform designed to streamline the operations of welfare groups and self-help societies.

It combines **USSD-based member interaction**, **ERPNext for backend management**, and **payment automation** via **M-Pesa** and **Africa’s Talking** APIs for USSD and SMS.

The system enables members to register, contribute, and access their welfare information directly through USSD — while administrators manage members, finances, and workflows from a unified ERPNext dashboard.

### **Core Objectives**

* Simplify **member registration** and management.
* Enable **mobile-based contribution tracking** and **package top-ups** via M-Pesa.
* Provide a **real-time dashboard** for welfare administrators using ERPNext.
* Integrate **automated SMS notifications** and **transaction alerts** via Africa’s Talking.
* Support **scalable and cloud-ready deployment** for multiple welfare groups.

### **System Architecture**

The system is composed of three major layers:

1. **Frontend (USSD Layer)**

   * Managed via **Africa’s Talking USSD API**
   * Handles user interactions such as registration, balance inquiry, and contributions.
   * Sends requests to the middleware service for processing.

2. **Middleware (Integration Layer)**

   * Built using **Node.js**.
   * Acts as the communication bridge between USSD, M-Pesa, and ERPNext.
   * Handles:

     * Validation of USSD inputs.
     * M-Pesa STK push initiation (via Daraja API).
     * Routing messages to ERPNext for record updates.
     * Sending automated SMS responses.

3. **Backend (ERPNext Layer)**

   * Hosted on **ERPNext Cloud** or **Frappe Cloud**.
   * Contains custom **Doctypes**, **workflows**, and **fixtures** under the app `WelfareLink_app`.
   * Manages:
     * Member profiles
     * Contributions & statements
     * Welfare events
     * System users and roles
     * Reporting dashboards

### **Integrations**

### **Repository Structure**

```
welfareLink-digital-system/
│
├── docs/                       # Docs, API specs, and workflow diagrams
├── welfarelink-middleware/       # Integration logic (Node.js / Python)
├       ├── services/
├       ├── routes/                 # Setup and deployment scripts
├       ├── config/              # Env variables and system configs
├── README.md
|── Server.js                # Project overview (this file)
└── .env                     # Sample environment configuration file