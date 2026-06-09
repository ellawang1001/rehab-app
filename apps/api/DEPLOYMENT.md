# Production Deployment Guide

## Database Reset and Initialization

### Method 1: Using Prisma Commands (Recommended)

```bash
cd apps/api

# 1. Reset the database (delete all data and re-migrate)
npx prisma migrate reset --force

# 2. Insert the admin account
npx tsx scripts/seed-admin.ts
```

### Method 2: Using the Reset Script

**Linux/Mac:**
```bash
cd apps/api
chmod +x scripts/reset_production.sh
./scripts/reset_production.sh
```

**Windows (PowerShell):**
```powershell
cd apps/api
npx prisma migrate reset --force
npx prisma migrate deploy
npx prisma generate
npx tsx scripts/seed-admin.ts
```

## Admin Account

| Field | Value |
|------|------|
| Email | `admin@localhost` |
| Password | `wangok1` |

## Post-Deployment Verification

```bash
# Check whether the API is running properly
curl http://<your-api-url>/health

# Check whether the admin account exists
curl -X POST http://<your-api-url>/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@localhost","password":"wangok1"}'
```

## Environment Variable Configuration

Make sure the following variables are configured in the production environment:

```env
DATABASE_URL=postgresql://user:password@host:5432/database
PORT=3000
JWT_SECRET=<your-secret-key>
NODE_ENV=production
```
