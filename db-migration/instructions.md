<!-- DATABASE DEPLOYMENT FILE -->

# Step 1: Install PostgreSQL

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib -y
```

Verify installation:

```bash
psql --version
```

# step 2: Start PostgreSQL service

```bash
sudo service postgresql start
sudo service postgresql status  # optional
```

# Step 3: Create Database

Use the Linux `postgres` SUPER user to create DB:

```bash
sudo -u postgres psql -c "CREATE DATABASE ussd_app_db;"
```

Verify it exists:

```bash
sudo -u postgres psql -c "\l"
```

We'll see `ussd_app_db` in the list.

# Step 4: Create Users/Roles with Passwords

Access posgress psql commandline thro'

```bash
sudo -u postgres psql

#Inside this psql command line run:

# Create ussd_app user
> CREATE ROLE ussd_app LOGIN PASSWORD 'user password in .env';

# Create worker_app user
> CREATE ROLE worker_app LOGIN PASSWORD 'user password in .env';

# Create erp_webhook user
> CREATE ROLE erp_webhook LOGIN PASSWORD 'user password in .env';

```

We'll verify roles:

```bash
sudo -u postgres psql -c "\du"
```

We should see all three roles listed. Leave the psql terminal using
\q

---

# Step 5: Run Your Schema

With the our `ussd_app_schema.sql` file exists in your current directory. We'll run:

```bash
sudo -u postgres psql -d ussd_app_db -f ussd_app_schema.sql
```

Verify tables by first accessing the database via psql:

```bash
#Access the database
sudo -u postgres psql -d ussd_app_db

# inside psql shell, run:

\dt  -- list tables
\d members  -- show table structure for members
\d pins
\d registration_queue
```

# Step 6: Verify Permissions and Security were properly set up

# Check user can’t update restricted fields:

```bash

# Test ussd_app cannot update members.status

#Via terminal, run
sudo -u postgres psql -d ussd_app_db -U ussd_app -c "UPDATE members SET status='ACTIVE' WHERE id=1;"

#Via Shell, run:
UPDATE members SET status='ACTIVE' WHERE id=1;

# Should fail due to trigger or permissions

```

# Check ERP Webhook can update:

```bash

sudo -u postgres psql -d ussd_app_db -U erp_webhook -c "UPDATE members SET status='ACTIVE' WHERE id=1;"

#or via Shell
UPDATE members SET status='ACTIVE' WHERE id=1;

# Should succeed

```

# Step 7: Test Connection from Your App

# The app should be able to connect easily

# EXTRAS

# To interact with different users with just one linux user profile
# Connect as postgres superuser and switch role
```bash
sudo -u postgres psql -d ussd_app_db
```

# Then switch roles
```bash
SET ROLE ussd_app;
```

# CHECK ROLE/ CURRENT USER
```bash
SELECT current_user;
```

