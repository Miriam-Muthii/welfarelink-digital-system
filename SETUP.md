# Tujilinde Companion Digital System - Setup Guide

This guide will help you set up the entire project including databases, Redis, and dependencies.

## Prerequisites

Before running the setup script, ensure you have:

1. **PostgreSQL** (v12 or higher)
   - Download from: https://www.postgresql.org/download/windows/
   - Or use Docker: `docker run --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:15`

2. **Redis**
   - Download from: https://github.com/microsoftarchive/redis/releases
   - Or use Docker: `docker run --name redis -p 6379:6379 -d redis:latest`
   - Or use WSL: `wsl sudo apt-get install redis-server`

3. **Node.js** (v16 or higher)
   - Download from: https://nodejs.org/

4. **Git Bash** (for Windows users)
   - Usually comes with Git for Windows

## Quick Setup

### Option 1: Automated Setup Script (Recommended)

Run the setup script in Git Bash:

```bash
./setup.sh
```

The script will guide you through:
1. Checking prerequisites
2. Setting up PostgreSQL database and users
3. Running database migrations
4. Creating `.env` file with your configuration
5. Installing npm dependencies
6. Verifying the setup

### Option 2: Manual Setup

If you prefer to set up manually, follow these steps:

#### 1. Database Setup

```bash
# Connect to PostgreSQL as superuser
psql -U postgres

# Create database
CREATE DATABASE ussd_app_db;

# Create users
CREATE ROLE ussd_app LOGIN PASSWORD 'qoZ9SYU6ByeuJSxv';
CREATE ROLE worker_app LOGIN PASSWORD 'p2Zau5r58xe6TP91';
CREATE ROLE erp_webhook LOGIN PASSWORD '9fy65EHwxhP0Nq1d';

# Exit psql
\q
```

#### 2. Run Migrations

```bash
# Navigate to migration directory
cd db-migration

# Run schema
psql -U postgres -d ussd_app_db -f schema.sql

# Or run individual files
psql -U postgres -d ussd_app_db -f sequences/sequences.sql
psql -U postgres -d ussd_app_db -f tables/members.sql
psql -U postgres -d ussd_app_db -f tables/registrations.sql
psql -U postgres -d ussd_app_db -f tables/payments.sql
psql -U postgres -d ussd_app_db -f tables/pins.sql
psql -U postgres -d ussd_app_db -f triggers/members_triggers.sql
psql -U postgres -d ussd_app_db -f triggers/registrations_triggers.sql
psql -U postgres -d ussd_app_db -f triggers/payments_triggers.sql
```

#### 3. Grant Permissions

```bash
psql -U postgres -d ussd_app_db <<EOF
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO worker_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO worker_app;

GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO ussd_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ussd_app;

GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO erp_webhook;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO erp_webhook;
EOF
```

#### 4. Environment Variables

Create a `.env` file in the `tujilinde-backend` directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development
DOMAIN=localhost:5000
INTERNAL_API_KEY=your_internal_api_key_here

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ussd_app_db
DB_POOL_MAX=20

# Database Users
USSD_APP_USERNAME=ussd_app
USSD_APP_PASSWORD=your_ussd_app_password
WORKER_DB_USERNAME=worker_app
WORKER_DB_PASSWORD=your_worker_app_password
WEBHOOK_DB_USERNAME=erp_webhook
WEBHOOK_DB_PASSWORD=your_webhook_password

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_URL=redis://localhost:6379
SESSION_ID=tujilinde_session

# ERP Configuration
ERP_BASEURL=https://your-erp-instance.com
ERP_TOKENKEY=your_erp_token_key

# M-Pesa Configuration
MPESA_ENVIRONMENT=sandbox
MPESA_SHORTCODE=your_shortcode
MPESA_PASSKEY=your_passkey
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret

# Bull Dashboard (Optional)
DASHBOARD_URL=http://localhost:3000
DASHBOARD_PORT=3000
```

#### 5. Install Dependencies

```bash
cd tujilinde-backend
npm install
```

#### 6. Start Services

```bash
# Start Redis (if not running as service)
redis-server

# Or using Docker
docker start redis

# Start the application
cd tujilinde-backend
npm start
```

## Using Docker (Alternative)

If you prefer Docker, you can use the provided `docker-composer.yml`:

```bash
# Start PostgreSQL and Redis
docker-compose up -d db redis

# Wait for services to be ready, then run migrations
psql -U postgres -h localhost -d ussd_app_db -f db-migration/schema.sql
```

## Verification

After setup, verify everything is working:

```bash
# Test database connection
psql -U ussd_app -d ussd_app_db -c "SELECT COUNT(*) FROM members;"

# Test Redis connection
redis-cli ping

# Check if tables exist
psql -U postgres -d ussd_app_db -c "\dt"
```

## Troubleshooting

### PostgreSQL Connection Issues

- **Windows**: Ensure PostgreSQL service is running: `services.msc` → PostgreSQL
- **Password issues**: Check `pg_hba.conf` for authentication settings
- **Port conflicts**: Ensure port 5432 is not in use

### Redis Connection Issues

- **Windows**: Start Redis service or use Docker
- **WSL**: Use `sudo service redis-server start`
- **Connection refused**: Check if Redis is running on port 6379

### Migration Errors

- Ensure you're connected as `postgres` superuser
- Check that database exists before running migrations
- Verify file paths are correct

### Environment Variables

- Ensure `.env` file is in `tujilinde-backend` directory
- Check that all required variables are set
- Verify database credentials match what you created

## Next Steps

1. Review and update `.env` file with your actual credentials
2. Start Redis: `redis-server` (or Docker)
3. Start the middleware: `cd tujilinde-backend && npm start`
4. Start the worker: `cd tujilinde-backend/tujilinde-worker && node src/index.js`

## Support

For issues or questions, please check:
- Database migration instructions: `db-migration/instructions.md`
- Project structure: `Docs/ProjectStructure.md`
- Main README: `README.md`

