#!/bin/bash

# Tujilinde Companion Digital System - Setup Script
# This script sets up PostgreSQL, Redis, database migrations, and project dependencies
# For Windows users: Run this script in Git Bash

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored messages
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check PostgreSQL connection
check_postgres() {
    if command_exists psql; then
        print_success "PostgreSQL is installed"
        psql --version
        return 0
    else
        print_error "PostgreSQL is not installed or not in PATH"
        print_info "Please install PostgreSQL from: https://www.postgresql.org/download/windows/"
        print_info "Or use Docker: docker run --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:15"
        return 1
    fi
}

# Function to check Redis
check_redis() {
    if command_exists redis-cli; then
        print_success "Redis is installed"
        redis-cli --version
        return 0
    else
        print_warning "Redis is not installed or not in PATH"
        print_info "You can install Redis for Windows from: https://github.com/microsoftarchive/redis/releases"
        print_info "Or use Docker: docker run --name redis -p 6379:6379 -d redis:latest"
        print_info "Or use WSL: wsl sudo apt-get install redis-server"
        return 1
    fi
}

# Function to check Node.js
check_node() {
    if command_exists node; then
        print_success "Node.js is installed"
        node --version
        npm --version
        return 0
    else
        print_error "Node.js is not installed"
        print_info "Please install Node.js from: https://nodejs.org/"
        return 1
    fi
}

# Function to prompt for PostgreSQL superuser password
get_postgres_password() {
    if [ -z "$PGPASSWORD" ]; then
        echo ""
        read -sp "Enter PostgreSQL superuser (postgres) password: " POSTGRES_PASSWORD
        echo ""
        export PGPASSWORD="$POSTGRES_PASSWORD"
    else
        POSTGRES_PASSWORD="$PGPASSWORD"
    fi
}

# Function to create database and users
setup_database() {
    print_info "Setting up PostgreSQL database..."
    
    # Get database name and credentials from user or use defaults
    read -p "Enter database name [default: ussd_app_db]: " DB_NAME
    DB_NAME=${DB_NAME:-ussd_app_db}
    
    read -p "Enter USSD app username [default: ussd_app]: " USSD_USER
    USSD_USER=${USSD_USER:-ussd_app}
    
    read -sp "Enter password for $USSD_USER: " USSD_PASS
    echo ""
    
    read -p "Enter Worker app username [default: worker_app]: " WORKER_USER
    WORKER_USER=${WORKER_USER:-worker_app}
    
    read -sp "Enter password for $WORKER_USER: " WORKER_PASS
    echo ""
    
    read -p "Enter ERP Webhook username [default: erp_webhook]: " WEBHOOK_USER
    WEBHOOK_USER=${WEBHOOK_USER:-erp_webhook}
    
    read -sp "Enter password for $WEBHOOK_USER: " WEBHOOK_PASS
    echo ""
    
    # Try to connect as postgres user
    print_info "Attempting to connect to PostgreSQL..."
    
    # Check if we can connect without password (trust authentication)
    if psql -U postgres -lqt 2>/dev/null | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
        print_warning "Database $DB_NAME already exists"
        read -p "Do you want to drop and recreate it? (y/N): " RECREATE
        if [[ "$RECREATE" =~ ^[Yy]$ ]]; then
            psql -U postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
            print_success "Dropped existing database"
        else
            print_info "Skipping database creation"
        fi
    fi
    
    # Create database if it doesn't exist
    if ! psql -U postgres -lqt 2>/dev/null | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
        psql -U postgres -c "CREATE DATABASE $DB_NAME;"
        print_success "Created database: $DB_NAME"
    fi
    
    # Create users
    print_info "Creating database users..."
    
    psql -U postgres -c "CREATE ROLE $USSD_USER LOGIN PASSWORD '$USSD_PASS';" 2>/dev/null || \
        psql -U postgres -c "ALTER ROLE $USSD_USER WITH PASSWORD '$USSD_PASS';"
    print_success "Created/updated user: $USSD_USER"
    
    psql -U postgres -c "CREATE ROLE $WORKER_USER LOGIN PASSWORD '$WORKER_PASS';" 2>/dev/null || \
        psql -U postgres -c "ALTER ROLE $WORKER_USER WITH PASSWORD '$WORKER_PASS';"
    print_success "Created/updated user: $WORKER_USER"
    
    psql -U postgres -c "CREATE ROLE $WEBHOOK_USER LOGIN PASSWORD '$WEBHOOK_PASS';" 2>/dev/null || \
        psql -U postgres -c "ALTER ROLE $WEBHOOK_USER WITH PASSWORD '$WEBHOOK_PASS';"
    print_success "Created/updated user: $WEBHOOK_USER"
    
    # Grant privileges
    print_info "Granting privileges..."
    psql -U postgres -d "$DB_NAME" <<EOF
GRANT CONNECT ON DATABASE $DB_NAME TO $USSD_USER;
GRANT CONNECT ON DATABASE $DB_NAME TO $WORKER_USER;
GRANT CONNECT ON DATABASE $DB_NAME TO $WEBHOOK_USER;
EOF
    
    # Store credentials for later use
    export DB_NAME_USED="$DB_NAME"
    export USSD_USER_USED="$USSD_USER"
    export USSD_PASS_USED="$USSD_PASS"
    export WORKER_USER_USED="$WORKER_USER"
    export WORKER_PASS_USED="$WORKER_PASS"
    export WEBHOOK_USER_USED="$WEBHOOK_USER"
    export WEBHOOK_PASS_USED="$WEBHOOK_PASS"
}

# Function to run migrations
run_migrations() {
    print_info "Running database migrations..."
    
    if [ -z "$DB_NAME_USED" ]; then
        print_error "Database not set up. Please run database setup first."
        return 1
    fi
    
    # Get the directory where migrations are located
    MIGRATION_DIR="db-migration"
    
    if [ ! -d "$MIGRATION_DIR" ]; then
        print_error "Migration directory not found: $MIGRATION_DIR"
        return 1
    fi
    
    # Run schema.sql which includes all migrations
    if [ -f "$MIGRATION_DIR/schema.sql" ]; then
        print_info "Running schema.sql..."
        cd "$MIGRATION_DIR"
        psql -U postgres -d "$DB_NAME_USED" -f schema.sql
        cd ..
        print_success "Schema migration completed"
    else
        print_warning "schema.sql not found, running individual migration files..."
        
        # Run sequences
        if [ -f "$MIGRATION_DIR/sequences/sequences.sql" ]; then
            psql -U postgres -d "$DB_NAME_USED" -f "$MIGRATION_DIR/sequences/sequences.sql"
        fi
        
        # Run tables
        for table in members registrations payments pins; do
            if [ -f "$MIGRATION_DIR/tables/$table.sql" ]; then
                psql -U postgres -d "$DB_NAME_USED" -f "$MIGRATION_DIR/tables/$table.sql"
            fi
        done
        
        # Run triggers
        for trigger in members registrations payments; do
            if [ -f "$MIGRATION_DIR/triggers/${trigger}_triggers.sql" ]; then
                psql -U postgres -d "$DB_NAME_USED" -f "$MIGRATION_DIR/triggers/${trigger}_triggers.sql"
            fi
        done
        
        print_success "Migrations completed"
    fi
    
    # Grant permissions on tables
    print_info "Granting table permissions..."
    psql -U postgres -d "$DB_NAME_USED" <<EOF
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO $WORKER_USER_USED;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO $WORKER_USER_USED;

GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO $USSD_USER_USED;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO $USSD_USER_USED;

GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO $WEBHOOK_USER_USED;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO $WEBHOOK_USER_USED;
EOF
    
    print_success "Database migrations completed successfully"
}

# Function to setup environment variables
setup_env() {
    print_info "Setting up environment variables..."
    
    if [ -f ".env" ]; then
        print_warning ".env file already exists"
        read -p "Do you want to overwrite it? (y/N): " OVERWRITE
        if [[ ! "$OVERWRITE" =~ ^[Yy]$ ]]; then
            print_info "Skipping .env file creation"
            return 0
        fi
    fi
    
    # Read database credentials if not set
    if [ -z "$DB_NAME_USED" ]; then
        read -p "Enter database name [default: ussd_app_db]: " DB_NAME
        DB_NAME=${DB_NAME:-ussd_app_db}
        read -p "Enter USSD app username [default: ussd_app]: " USSD_USER
        USSD_USER=${USSD_USER:-ussd_app}
        read -sp "Enter password for $USSD_USER: " USSD_PASS
        echo ""
        read -p "Enter Worker app username [default: worker_app]: " WORKER_USER
        WORKER_USER=${WORKER_USER:-worker_app}
        read -sp "Enter password for $WORKER_USER: " WORKER_PASS
        echo ""
        read -p "Enter ERP Webhook username [default: erp_webhook]: " WEBHOOK_USER
        WEBHOOK_USER=${WEBHOOK_USER:-erp_webhook}
        read -sp "Enter password for $WEBHOOK_USER: " WEBHOOK_PASS
        echo ""
    else
        DB_NAME="$DB_NAME_USED"
        USSD_USER="$USSD_USER_USED"
        USSD_PASS="$USSD_PASS_USED"
        WORKER_USER="$WORKER_USER_USED"
        WORKER_PASS="$WORKER_PASS_USED"
        WEBHOOK_USER="$WEBHOOK_USER_USED"
        WEBHOOK_PASS="$WEBHOOK_PASS_USED"
    fi
    
    # Get other environment variables
    read -p "Enter database host [default: localhost]: " DB_HOST
    DB_HOST=${DB_HOST:-localhost}
    
    read -p "Enter database port [default: 5432]: " DB_PORT
    DB_PORT=${DB_PORT:-5432}
    
    read -p "Enter Redis host [default: localhost]: " REDIS_HOST
    REDIS_HOST=${REDIS_HOST:-localhost}
    
    read -p "Enter Redis port [default: 6379]: " REDIS_PORT
    REDIS_PORT=${REDIS_PORT:-6379}
    
    read -p "Enter Redis password (leave empty if none): " REDIS_PASSWORD
    
    read -p "Enter server port [default: 5000]: " PORT
    PORT=${PORT:-5000}
    
    read -p "Enter NODE_ENV [default: development]: " NODE_ENV
    NODE_ENV=${NODE_ENV:-development}
    
    read -p "Enter domain (e.g., localhost:5000): " DOMAIN
    
    read -sp "Enter INTERNAL_API_KEY: " INTERNAL_API_KEY
    echo ""
    
    read -p "Enter ERP_BASEURL: " ERP_BASEURL
    
    read -sp "Enter ERP_TOKENKEY: " ERP_TOKENKEY
    echo ""
    
    # M-Pesa credentials
    print_info "M-Pesa Configuration (leave empty to skip):"
    read -p "Enter MPESA_ENVIRONMENT [sandbox/production]: " MPESA_ENVIRONMENT
    read -p "Enter MPESA_SHORTCODE: " MPESA_SHORTCODE
    read -p "Enter MPESA_PASSKEY: " MPESA_PASSKEY
    read -p "Enter MPESA_CONSUMER_KEY: " MPESA_CONSUMER_KEY
    read -sp "Enter MPESA_CONSUMER_SECRET: " MPESA_CONSUMER_SECRET
    echo ""
    
    # Create .env file
    cat > .env <<EOF
# Server Configuration
PORT=$PORT
NODE_ENV=$NODE_ENV
DOMAIN=$DOMAIN
INTERNAL_API_KEY=$INTERNAL_API_KEY

# Database Configuration
DB_HOST=$DB_HOST
DB_PORT=$DB_PORT
DB_NAME=$DB_NAME
DB_POOL_MAX=20

# Database Users
USSD_APP_USERNAME=$USSD_USER
USSD_APP_PASSWORD=$USSD_PASS
WORKER_DB_USERNAME=$WORKER_USER
WORKER_DB_PASSWORD=$WORKER_PASS
WEBHOOK_DB_USERNAME=$WEBHOOK_USER
WEBHOOK_DB_PASSWORD=$WEBHOOK_PASS

# Redis Configuration
REDIS_HOST=$REDIS_HOST
REDIS_PORT=$REDIS_PORT
REDIS_PASSWORD=$REDIS_PASSWORD
REDIS_URL=redis://${REDIS_PASSWORD:+$REDIS_PASSWORD@}$REDIS_HOST:$REDIS_PORT
SESSION_ID=tujilinde_session

# ERP Configuration
ERP_BASEURL=$ERP_BASEURL
ERP_TOKENKEY=$ERP_TOKENKEY

# M-Pesa Configuration
MPESA_ENVIRONMENT=${MPESA_ENVIRONMENT:-sandbox}
MPESA_SHORTCODE=$MPESA_SHORTCODE
MPESA_PASSKEY=$MPESA_PASSKEY
MPESA_CONSUMER_KEY=$MPESA_CONSUMER_KEY
MPESA_CONSUMER_SECRET=$MPESA_CONSUMER_SECRET

# Bull Dashboard (Optional)
DASHBOARD_URL=http://localhost:3000
DASHBOARD_PORT=3000
EOF
    
    print_success ".env file created successfully"
}

# Function to install npm dependencies
install_dependencies() {
    print_info "Installing npm dependencies..."
    
    if [ ! -f "tujilinde-backend/package.json" ]; then
        print_error "package.json not found in tujilinde-backend directory"
        return 1
    fi
    
    cd tujilinde-backend
    
    if [ -d "node_modules" ]; then
        print_warning "node_modules already exists"
        read -p "Do you want to reinstall dependencies? (y/N): " REINSTALL
        if [[ "$REINSTALL" =~ ^[Yy]$ ]]; then
            rm -rf node_modules package-lock.json
            npm install
        else
            print_info "Skipping dependency installation"
        fi
    else
        npm install
    fi
    
    cd ..
    print_success "Dependencies installed successfully"
}

# Function to verify setup
verify_setup() {
    print_info "Verifying setup..."
    
    # Check database connection
    if [ ! -z "$DB_NAME_USED" ]; then
        print_info "Testing database connection..."
        if psql -U postgres -d "$DB_NAME_USED" -c "\dt" > /dev/null 2>&1; then
            print_success "Database connection successful"
            psql -U postgres -d "$DB_NAME_USED" -c "\dt" | head -10
        else
            print_error "Database connection failed"
        fi
    fi
    
    # Check Redis connection
    if command_exists redis-cli; then
        print_info "Testing Redis connection..."
        if redis-cli ping > /dev/null 2>&1; then
            print_success "Redis connection successful"
        else
            print_warning "Redis connection failed (may not be running)"
        fi
    fi
    
    print_success "Setup verification completed"
}

# Main execution
main() {
    echo ""
    echo "=========================================="
    echo "  Tujilinde Setup Script"
    echo "=========================================="
    echo ""
    
    # Check prerequisites
    print_info "Checking prerequisites..."
    check_node || exit 1
    check_postgres || exit 1
    check_redis || print_warning "Redis check failed, but continuing..."
    echo ""
    
    # Get PostgreSQL password
    get_postgres_password
    
    # Menu
    echo ""
    echo "What would you like to set up?"
    echo "1) Full setup (Database + Migrations + Env + Dependencies)"
    echo "2) Database only"
    echo "3) Run migrations only"
    echo "4) Setup environment variables only"
    echo "5) Install dependencies only"
    echo "6) Verify setup"
    echo ""
    read -p "Enter your choice [1-6]: " CHOICE
    
    case $CHOICE in
        1)
            setup_database
            run_migrations
            setup_env
            install_dependencies
            verify_setup
            ;;
        2)
            setup_database
            ;;
        3)
            if [ -z "$DB_NAME_USED" ]; then
                read -p "Enter database name: " DB_NAME_USED
            fi
            run_migrations
            ;;
        4)
            setup_env
            ;;
        5)
            install_dependencies
            ;;
        6)
            verify_setup
            ;;
        *)
            print_error "Invalid choice"
            exit 1
            ;;
    esac
    
    echo ""
    print_success "Setup completed!"
    echo ""
    print_info "Next steps:"
    echo "  1. Review and update .env file if needed"
    echo "  2. Start Redis: redis-server (or docker run -d -p 6379:6379 redis)"
    echo "  3. Start the middleware: cd tujilinde-backend && npm start"
    echo ""
}

# Run main function
main

