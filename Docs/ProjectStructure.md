# Project Structure and Environment Variables

This document provides a comprehensive overview of the project folder structure, purpose of each directory, and the environment variables required for proper configuration.

It is intended for developers, contributors, or collaborators who need to understand, extend, or maintain the project.

---

## Table of Contents

1. [Folder Structure](#folder-structure)
2. [Folder Descriptions](#folder-descriptions)
3. [Environment Variables (`.env`)](#environment-variables-env)
4. [Best Practices](#best-practices)
5. [Getting Started](#getting-started)

---

## Folder Structure

```
.
├── config/                  
├── Docs/                    
├── routes/                  
├── services/                
│   ├── m-pesa/              
│   │   ├── middlewares/     
│   │   └── utils/           
│   ├── sms/                 
│   └── ussd/                
├── node_modules/            
├── package.json             
├── .env                     
├── .gitignore               
└── server.js / app.js       
```

---

## Folder Descriptions

### 1. `config/`

* Contains all configuration files for the project.
* Commonly includes:

  * `db.js` → Database connection logic.
  * `constants.js` → Project constants like status codes, response messages.
  * `logger.js` → Application logging configuration.
* **Purpose:** Centralizes all configuration settings, reducing hard-coded values in your code.

---

### 2. `Docs/`

* Contains project documentation.
* Recommended structure:

  ```
  Docs/
  ├── ProjectStructure.md       # Folder & .env documentation
  ├── API.md                    # API endpoint reference
  ├── Architecture.md           # System architecture diagrams
  └── README.md                 # Optional documentation overview
  ```
* **Purpose:** Helps new developers onboard quickly, and serves as a reference for architecture, APIs, and workflow.

---

### 3. `routes/`

* Contains Express route definitions.
* Each module should represent a functional area:

  ```
  routes/
  ├── m-pesa.js
  ├── sms.js
  └── ussd.js
  ```
* **Purpose:** Defines the endpoints and links them to controller/service logic.

---

### 4. `services/`

* Implements core business logic and external service integrations.

#### `services/m-pesa/`

* Handles M-Pesa payment processing.

  ```
  services/m-pesa/
  ├── middlewares/       # Request validation, authentication, logging
  └── utils/             # Helper functions like token generation, encryption
  ```
* **Purpose:** Isolates M-Pesa logic from other parts of the codebase.

#### `services/sms/`

* Handles SMS notifications using providers like Africa’s Talking or Twilio.
* Responsible for:

  * Formatting messages
  * Sending requests to SMS gateway
  * Handling responses

#### `services/ussd/`

* Handles USSD session requests and responses.
* Implements:

  * Menu navigation
  * Input validation
  * Response formatting

---

## Environment Variables (`.env`)

Your `.env` file stores all sensitive keys, credentials, and runtime configuration. **Never commit this file** to GitHub.

### Example `.env`

```bash
# Server
PORT=3000
NODE_ENV=development

# M-Pesa
MPESA_CONSUMER_KEY=
MPESA_CONSUMER_SECRET=
MPESA_BASE_URL=
MPESA_CALLBACK_URL=
