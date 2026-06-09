# Rehab Assistant - Development Environment Setup Guide

## Prerequisites

### 1. Install Docker Desktop (required)

Since the application uses a PostgreSQL database, you need to install Docker Desktop to run the database container.

**Download and Installation Steps:**

1. Visit the Docker official download page:
   https://www.docker.com/products/docker-desktop/

2. Download Docker Desktop for Windows

3. Run the installer and complete the installation following the wizard

4. Start Docker Desktop and wait for the Docker engine to start (the status bar shows green)

5. Verify the installation:
   ```bash
   docker --version
   docker compose version
   ```

### 2. Install Node.js

Make sure Node.js 20+ is installed:
```bash
node --version  # should show v20.x.x or higher
npm --version   # should show 10.x.x or higher
```

---

## Quick Start

### Step 1: Install dependencies

Run in the project root directory:
```bash
npm install
```

### Step 2: Configure environment variables

**Backend environment variables** (`apps/api/.env`):
```env
# Database configuration (Docker PostgreSQL)
DATABASE_URL=postgresql://postgres:postgres_password@localhost:5432/rehab_db

# JWT authentication configuration
JWT_SECRET=dev-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# Application configuration
NODE_ENV=development
PORT=3001
```

**Frontend environment variables** (`apps/web/.env`):
```env
VITE_API_URL=http://localhost:3001
```

### Step 3: Start the Docker database

Run in the project root directory:
```bash
docker compose up -d db
```

Wait for the database container to start:
```bash
docker compose ps
# You should see the rehab-db container with status "healthy"
```

### Step 4: Run the database migration

```bash
npm run db:generate
npm run db:migrate
```

### Step 5: Start the development server

**Method A: Start frontend and backend together**
```bash
npm run dev
```

**Method B: Start separately**

Backend API:
```bash
npm run dev:api
```

Frontend Web:
```bash
npm run dev:web
```

---

## Verify the Installation

### 1. Check API health status

Visit: http://localhost:3001/health

Should return:
```json
{
  "status": "healthy",
  "timestamp": "..."
}
```

### 2. Test user registration

Test using curl:
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test1234",
    "name": "Test User"
  }'
```

Successful response:
```json
{
  "message": "Registration successful",
  "user": {
    "id": "...",
    "email": "test@example.com",
    "name": "Test User",
    "role": "USER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### 3. Test user login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test1234"
  }'
```

### 4. Test the frontend

Visit: http://localhost:3000

- Click the "Login" or "Register" button
- Test the user registration and login flow

---

## FAQ

### Q1: Docker container fails to start

**Solution:**
```bash
# View container logs
docker compose logs db

# Restart the container
docker compose down
docker compose up -d db
```

### Q2: Port is occupied (EADDRINUSE)

**Port 3001 is occupied:**
```bash
# Windows: Find the process occupying the port
netstat -ano | findstr :3001
# Then taskkill /PID <PID> /F

# Or modify PORT in apps/api/.env
```

**Port 3000 is occupied:**
```bash
# Modify the frontend port (in vite.config.ts)
```

### Q3: Prisma client not generated

**Solution:**
```bash
npm run db:generate
```

### Q4: Database migration fails

**Solution:**
```bash
# Reset the database (warning: deletes all data)
docker compose down
docker volume rm rehab-project_postgres_data
docker compose up -d db

# Re-run the migration
npm run db:migrate
```

---

## Next Steps in Development

After completing the environment setup, you can continue developing the following features:

1. **Authentication features** (completed)
   - ✅ User registration
   - ✅ User login
   - ✅ JWT authentication
   - ⏳ Forgot password
   - ⏳ Update profile

2. **Admin backend features**
   - ⏳ Exercise library management
   - ⏳ Rehab plan template management
   - ⏳ Training plan template management

3. **User features**
   - ⏳ Surgery record management
   - ⏳ Rehab plan generation
   - ⏳ Training plan creation
   - ⏳ Check-in feature

---

## Project Structure

```
rehab-project/
├── apps/
│   ├── api/              # Backend API
│   │   ├── src/
│   │   │   ├── controllers/   # Controllers
│   │   │   ├── middleware/    # Middleware
│   │   │   ├── routes/        # Routes
│   │   │   ├── utils/         # Utility functions
│   │   │   └── index.ts       # Entry file
│   │   ├── prisma/            # Database Schema
│   │   └── .env               # Environment variables
│   │
│   └── web/              # Frontend Web
│       ├── src/
│       │   ├── components/    # UI components
│       │   ├── pages/         # Page components
│       │   ├── hooks/         # React Hooks
│       │   ├── lib/           # Utility library
│       │   └── App.tsx        # Main application
│       └── .env               # Environment variables
│
├── docker-compose.yml    # Docker configuration
└── package.json          # Project configuration
```

---

## Useful Commands

```bash
# Development
npm run dev              # Start frontend and backend together
npm run dev:api          # Start backend only
npm run dev:web          # Start frontend only

# Database
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run database migration
npm run db:studio        # Open Prisma Studio

# Build
npm run build            # Build all projects
npm run build:api        # Build backend only
npm run build:web        # Build frontend only

# Testing
npm run test             # Run tests
```

---

## Getting Help

If you run into problems:
1. Check the "FAQ" section of this guide
2. Review the relevant log output
3. Refer to the project documentation
