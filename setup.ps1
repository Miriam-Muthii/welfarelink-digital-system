# Tujilinde Companion Digital System - PowerShell Setup Script
# For Windows users who prefer PowerShell over Git Bash

param(
    [switch]$SkipChecks,
    [string]$DatabaseName = "ussd_app_db",
    [string]$PostgresUser = "postgres"
)

$ErrorActionPreference = "Stop"

# Colors for output
function Write-Info {
    Write-Host "[INFO] $args" -ForegroundColor Blue
}

function Write-Success {
    Write-Host "[SUCCESS] $args" -ForegroundColor Green
}

function Write-Warning {
    Write-Host "[WARNING] $args" -ForegroundColor Yellow
}

function Write-Error {
    Write-Host "[ERROR] $args" -ForegroundColor Red
}

# Check if command exists
function Test-Command {
    param([string]$Command)
    $null = Get-Command $Command -ErrorAction SilentlyContinue
    return $?
}

# Check prerequisites
function Test-Prerequisites {
    Write-Info "Checking prerequisites..."
    
    # Check Node.js
    if (Test-Command "node") {
        Write-Success "Node.js is installed"
        node --version
        npm --version
    } else {
        Write-Error "Node.js is not installed. Please install from https://nodejs.org/"
        return $false
    }
    
    # Check PostgreSQL
    if (Test-Command "psql") {
        Write-Success "PostgreSQL is installed"
        psql --version
    } else {
        Write-Error "PostgreSQL is not installed or not in PATH"
        Write-Info "Please install PostgreSQL from: https://www.postgresql.org/download/windows/"
        return $false
    }
    
    # Check Redis (optional)
    if (Test-Command "redis-cli") {
        Write-Success "Redis is installed"
        redis-cli --version
    } else {
        Write-Warning "Redis is not installed. You can use Docker or install from GitHub releases"
    }
    
    return $true
}

# Setup database
function Setup-Database {
    param(
        [string]$DbName,
        [string]$PgUser
    )
    
    Write-Info "Setting up PostgreSQL database..."
    
    $ussdUser = Read-Host "Enter USSD app username [default: ussd_app]"
    if ([string]::IsNullOrWhiteSpace($ussdUser)) { $ussdUser = "ussd_app" }
    
    $ussdPass = Read-Host "Enter password for $ussdUser" -AsSecureString
    $ussdPassPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToBSTR($ussdPass)
    )
    
    $workerUser = Read-Host "Enter Worker app username [default: worker_app]"
    if ([string]::IsNullOrWhiteSpace($workerUser)) { $workerUser = "worker_app" }
    
    $workerPass = Read-Host "Enter password for $workerUser" -AsSecureString
    $workerPassPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToBSTR($workerPass)
    )
    
    $webhookUser = Read-Host "Enter ERP Webhook username [default: erp_webhook]"
    if ([string]::IsNullOrWhiteSpace($webhookUser)) { $webhookUser = "erp_webhook" }
    
    $webhookPass = Read-Host "Enter password for $webhookUser" -AsSecureString
    $webhookPassPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToBSTR($webhookPass)
    )
    
    # Create database
    Write-Info "Creating database: $DbName"
    $env:PGPASSWORD = Read-Host "Enter PostgreSQL superuser password" -AsSecureString | 
        ForEach-Object { [Runtime.InteropServices.Marshal]::PtrToStringAuto(
            [Runtime.InteropServices.Marshal]::SecureStringToBSTR($_)
        ) }
    
    psql -U $PgUser -c "CREATE DATABASE $DbName;" 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Created database: $DbName"
    } else {
        Write-Warning "Database may already exist, continuing..."
    }
    
    # Create users
    Write-Info "Creating database users..."
    
    $users = @(
        @{Name=$ussdUser; Password=$ussdPassPlain},
        @{Name=$workerUser; Password=$workerPassPlain},
        @{Name=$webhookUser; Password=$webhookPassPlain}
    )
    
    foreach ($user in $users) {
        $sql = "CREATE ROLE $($user.Name) LOGIN PASSWORD '$($user.Password)';"
        psql -U $PgUser -c $sql 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Success "Created user: $($user.Name)"
        } else {
            # Try to alter password if user exists
            $sql = "ALTER ROLE $($user.Name) WITH PASSWORD '$($user.Password)';"
            psql -U $PgUser -c $sql 2>$null
            Write-Success "Updated user: $($user.Name)"
        }
    }
    
    # Grant privileges
    Write-Info "Granting privileges..."
    $grantSql = @"
GRANT CONNECT ON DATABASE $DbName TO $ussdUser;
GRANT CONNECT ON DATABASE $DbName TO $workerUser;
GRANT CONNECT ON DATABASE $DbName TO $webhookUser;
"@
    psql -U $PgUser -d $DbName -c $grantSql
    
    return @{
        DbName = $DbName
        UssdUser = $ussdUser
        UssdPass = $ussdPassPlain
        WorkerUser = $workerUser
        WorkerPass = $workerPassPlain
        WebhookUser = $webhookUser
        WebhookPass = $webhookPassPlain
    }
}

# Run migrations
function Run-Migrations {
    param(
        [string]$DbName,
        [string]$PgUser
    )
    
    Write-Info "Running database migrations..."
    
    $migrationDir = "db-migration"
    if (-not (Test-Path $migrationDir)) {
        Write-Error "Migration directory not found: $migrationDir"
        return $false
    }
    
    if (Test-Path "$migrationDir\schema.sql") {
        Write-Info "Running schema.sql..."
        psql -U $PgUser -d $DbName -f "$migrationDir\schema.sql"
        Write-Success "Schema migration completed"
    } else {
        Write-Warning "schema.sql not found, running individual migration files..."
        # Run individual files
        $files = @(
            "sequences\sequences.sql",
            "tables\members.sql",
            "tables\registrations.sql",
            "tables\payments.sql",
            "tables\pins.sql",
            "triggers\members_triggers.sql",
            "triggers\registrations_triggers.sql",
            "triggers\payments_triggers.sql"
        )
        
        foreach ($file in $files) {
            $fullPath = Join-Path $migrationDir $file
            if (Test-Path $fullPath) {
                psql -U $PgUser -d $DbName -f $fullPath
            }
        }
    }
    
    Write-Success "Migrations completed"
    return $true
}

# Setup environment file
function Setup-Environment {
    param($DbConfig)
    
    Write-Info "Setting up environment variables..."
    
    if (Test-Path "tujilinde-backend\.env") {
        $overwrite = Read-Host ".env file exists. Overwrite? (y/N)"
        if ($overwrite -ne "y" -and $overwrite -ne "Y") {
            Write-Info "Skipping .env file creation"
            return
        }
    }
    
    $dbHost = Read-Host "Enter database host [default: localhost]"
    if ([string]::IsNullOrWhiteSpace($dbHost)) { $dbHost = "localhost" }
    
    $dbPort = Read-Host "Enter database port [default: 5432]"
    if ([string]::IsNullOrWhiteSpace($dbPort)) { $dbPort = "5432" }
    
    $redisHost = Read-Host "Enter Redis host [default: localhost]"
    if ([string]::IsNullOrWhiteSpace($redisHost)) { $redisHost = "localhost" }
    
    $redisPort = Read-Host "Enter Redis port [default: 6379]"
    if ([string]::IsNullOrWhiteSpace($redisPort)) { $redisPort = "6379" }
    
    $port = Read-Host "Enter server port [default: 5000]"
    if ([string]::IsNullOrWhiteSpace($port)) { $port = "5000" }
    
    $nodeEnv = Read-Host "Enter NODE_ENV [default: development]"
    if ([string]::IsNullOrWhiteSpace($nodeEnv)) { $nodeEnv = "development" }
    
    $domain = Read-Host "Enter domain (e.g., localhost:5000)"
    $internalApiKey = Read-Host "Enter INTERNAL_API_KEY" -AsSecureString | 
        ForEach-Object { [Runtime.InteropServices.Marshal]::PtrToStringAuto(
            [Runtime.InteropServices.Marshal]::SecureStringToBSTR($_)
        ) }
    
    $erpBaseUrl = Read-Host "Enter ERP_BASEURL"
    $erpTokenKey = Read-Host "Enter ERP_TOKENKEY" -AsSecureString | 
        ForEach-Object { [Runtime.InteropServices.Marshal]::PtrToStringAuto(
            [Runtime.InteropServices.Marshal]::SecureStringToBSTR($_)
        ) }
    
    $envContent = @"
# Server Configuration
PORT=$port
NODE_ENV=$nodeEnv
DOMAIN=$domain
INTERNAL_API_KEY=$internalApiKey

# Database Configuration
DB_HOST=$dbHost
DB_PORT=$dbPort
DB_NAME=$($DbConfig.DbName)
DB_POOL_MAX=20

# Database Users
USSD_APP_USERNAME=$($DbConfig.UssdUser)
USSD_APP_PASSWORD=$($DbConfig.UssdPass)
WORKER_DB_USERNAME=$($DbConfig.WorkerUser)
WORKER_DB_PASSWORD=$($DbConfig.WorkerPass)
WEBHOOK_DB_USERNAME=$($DbConfig.WebhookUser)
WEBHOOK_DB_PASSWORD=$($DbConfig.WebhookPass)

# Redis Configuration
REDIS_HOST=$redisHost
REDIS_PORT=$redisPort
REDIS_PASSWORD=
REDIS_URL=redis://$redisHost`:$redisPort
SESSION_ID=tujilinde_session

# ERP Configuration
ERP_BASEURL=$erpBaseUrl
ERP_TOKENKEY=$erpTokenKey

# M-Pesa Configuration
MPESA_ENVIRONMENT=sandbox
MPESA_SHORTCODE=
MPESA_PASSKEY=
MPESA_CONSUMER_KEY=
MPESA_CONSUMER_SECRET=

# Bull Dashboard (Optional)
DASHBOARD_URL=http://localhost:3000
DASHBOARD_PORT=3000
"@
    
    $envContent | Out-File -FilePath "tujilinde-backend\.env" -Encoding utf8
    Write-Success ".env file created successfully"
}

# Install dependencies
function Install-Dependencies {
    Write-Info "Installing npm dependencies..."
    
    if (-not (Test-Path "tujilinde-backend\package.json")) {
        Write-Error "package.json not found"
        return $false
    }
    
    Push-Location "tujilinde-backend"
    
    if (Test-Path "node_modules") {
        $reinstall = Read-Host "node_modules exists. Reinstall? (y/N)"
        if ($reinstall -eq "y" -or $reinstall -eq "Y") {
            Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
            npm install
        }
    } else {
        npm install
    }
    
    Pop-Location
    Write-Success "Dependencies installed successfully"
    return $true
}

# Main execution
function Main {
    Write-Host ""
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host "  Tujilinde Setup Script (PowerShell)" -ForegroundColor Cyan
    Write-Host "==========================================" -ForegroundColor Cyan
    Write-Host ""
    
    if (-not $SkipChecks) {
        if (-not (Test-Prerequisites)) {
            Write-Error "Prerequisites check failed"
            exit 1
        }
    }
    
    Write-Host ""
    Write-Host "What would you like to set up?"
    Write-Host "1) Full setup (Database + Migrations + Env + Dependencies)"
    Write-Host "2) Database only"
    Write-Host "3) Run migrations only"
    Write-Host "4) Setup environment variables only"
    Write-Host "5) Install dependencies only"
    Write-Host ""
    $choice = Read-Host "Enter your choice [1-5]"
    
    $dbConfig = $null
    
    switch ($choice) {
        "1" {
            $dbConfig = Setup-Database -DbName $DatabaseName -PgUser $PostgresUser
            Run-Migrations -DbName $dbConfig.DbName -PgUser $PostgresUser
            Setup-Environment -DbConfig $dbConfig
            Install-Dependencies
        }
        "2" {
            $dbConfig = Setup-Database -DbName $DatabaseName -PgUser $PostgresUser
        }
        "3" {
            Run-Migrations -DbName $DatabaseName -PgUser $PostgresUser
        }
        "4" {
            # Create minimal config for env setup
            $dbConfig = @{
                DbName = $DatabaseName
                UssdUser = "ussd_app"
                UssdPass = ""
                WorkerUser = "worker_app"
                WorkerPass = ""
                WebhookUser = "erp_webhook"
                WebhookPass = ""
            }
            Setup-Environment -DbConfig $dbConfig
        }
        "5" {
            Install-Dependencies
        }
        default {
            Write-Error "Invalid choice"
            exit 1
        }
    }
    
    Write-Host ""
    Write-Success "Setup completed!"
    Write-Host ""
    Write-Info "Next steps:"
    Write-Host "  1. Review and update .env file if needed"
    Write-Host "  2. Start Redis: redis-server (or docker run -d -p 6379:6379 redis)"
    Write-Host "  3. Start the middleware: cd tujilinde-backend; npm start"
    Write-Host ""
}

# Run main function
Main

