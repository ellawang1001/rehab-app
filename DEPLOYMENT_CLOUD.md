# Rehab Assistant - Cloud Platform Deployment Guide

## Deployment Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        User Access                               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  Frontend Layer - Vercel (Global CDN acceleration)              │
│  https://your-app.vercel.app                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  React 18 + Vite static assets                           │   │
│  │  Auto HTTPS / Auto compression / Edge caching            │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ API requests
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  Backend Layer - Railway / Render                               │
│  https://your-api.railway.app                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Node.js + Express API service                            │   │
│  │  JWT auth / File upload / Scheduled tasks                 │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Database connection
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  Data Layer - Railway PostgreSQL / Neon                         │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  PostgreSQL 15                                            │   │
│  │  Auto backup / High availability / SSL connection        │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Part One: Database Deployment

### Option A: Railway PostgreSQL (Recommended)

**Steps:**

1. Visit [railway.app](https://railway.app) and log in with your GitHub account

2. Click "New Project" → "Provision PostgreSQL"

3. Wait for the database to be created, then click the database card

4. Go to the "Data" tab and copy the connection string (format below):
   ```
   postgresql://user:password@host:port/database
   ```

5. Click into "Settings" → click "Copy Domain" to record the database address

**Free Quota:**
- $5 free credit per month
- 1GB database storage
- Sufficient for personal/small team use

### Option B: Neon PostgreSQL (Completely free)

**Steps:**

1. Visit [neon.tech](https://neon.tech) and log in with your GitHub account

2. Click "Create a project"

3. Enter a project name (e.g.: rehab-app)

4. After creation, copy the connection string (format below):
   ```
   postgresql://user:password@ep-xxx.region.aws.neon.tech/database?sslmode=require
   ```

**Free Quota:**
- 0.5 GB storage
- Serverless architecture, billed by usage
- Completely free tier

---

## Part Two: Backend API Deployment

### Deploy the API Using Railway

**Steps:**

1. **Prepare the code**
   ```bash
   cd /d/claude/rehab-project
   # Make sure the code is committed to GitHub
   git init
   git add .
   git commit -m "Initial commit"
   # Push to GitHub
   git remote add origin https://github.com/your-username/rehab-project.git
   git push -u origin main
   ```

2. **Create a service on Railway**
   - Visit [railway.app](https://railway.app)
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your `rehab-project` repository

3. **Configure environment variables**
   
   In the Railway panel, click "Variables" and add the following variables:

   | Variable Name | Value | Description |
   |-------|-----|------|
   | `DATABASE_URL` | `postgresql://...` | Copy from Part One |
   | `JWT_SECRET` | `your-super-secret-key-min-32-chars` | Random 32-character key |
   | `JWT_EXPIRES_IN` | `7d` | Token validity period |
   | `PORT` | `3000` | Railway assigns automatically |
   | `NODE_ENV` | `production` | Production environment |
   | `API_URL` | `https://your-api.railway.app` | Obtained after deployment |
   | `FRONTEND_URL` | `https://your-app.vercel.app` | Frontend address |
   | `UPLOAD_DIR` | `/app/uploads` | Railway filesystem path |
   | `MAX_UPLOAD_SIZE` | `10485760` | 10MB limit |

4. **Configure the Procfile (create in the project root)**
   
   Create the file `apps/api/Procfile`:
   ```
   web: node dist/index.js
   ```

5. **Configure railway.toml (create in the project root)**
   
   Create the file `apps/api/railway.toml`:
   ```toml
   [build]
   command = "npm run build"
   
   [deploy]
   startCommand = "node dist/index.js"
   restartPolicyType = "ON_FAILURE"
   ```

6. **Wait for deployment to complete**
   - Railway automatically detects the Node.js project
   - Automatically runs `npm install` and `npm run build`
   - After successful deployment, it assigns a `*.railway.app` domain

---

### Deploy the API Using Render (Alternative)

**Steps:**

1. Visit [render.com](https://render.com) and log in with your GitHub account

2. Click "New" → "Web Service"

3. Connect your GitHub repository

4. Configure the service:
   - **Name**: `rehab-api`
   - **Region**: Choose the one closest to users (Tokyo or Singapore recommended)
   - **Branch**: `main`
   - **Root Directory**: `apps/api`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node dist/index.js`

5. Configure environment variables (same as Railway)

6. Choose the instance type:
   - **Free**: Free but sleeps (not suitable for production)
   - **Standard**: $7/month (recommended)

---

## Part Three: Frontend Deployment

### Deploy the Frontend Using Vercel

**Steps:**

1. **Prepare the code**
   
   Make sure the frontend build configuration is correct; check `apps/web/vite.config.ts`:
   ```typescript
   define: {
     'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || 'https://your-api.railway.app')
   }
   ```

2. **Install Vercel CLI (optional)**
   ```bash
   npm i -g vercel
   ```

3. **Deployment Method A: Via the Vercel website**
   
   - Visit [vercel.com](https://vercel.com) and log in with your GitHub account
   - Click "Add New Project"
   - Select the `rehab-project` repository
   - Configure:
     - **Framework Preset**: `Vite`
     - **Root Directory**: `apps/web`
     - **Build Command**: `npm run build`
     - **Output Directory**: `dist`
   
   - Add environment variables:
     | Variable Name | Value |
     |-------|-----|
     | `VITE_API_URL` | `https://your-api.railway.app` |

4. **Deployment Method B: Via CLI**
   ```bash
   cd /d/claude/rehab-project/apps/web
   
   # Log in to Vercel
   vercel login
   
   # Deploy (first time)
   vercel --prod
   
   # Or link an existing project
   vercel link
   vercel --prod
   ```

5. **Configure a custom domain (optional)**
   - Click "Domains" in the Vercel project settings
   - Add your domain
   - Configure the DNS records as instructed

---

## Part Four: Configuration Files

### Create `.vercelignore` in the project root
```
node_modules
.git
*.log
.DS_Store
apps/api
dist
uploads
```

### Create `vercel.json` in the project root
```json
{
  "buildCommand": "cd apps/web && npm install && npm run build",
  "outputDirectory": "apps/web/dist",
  "devCommand": "cd apps/web && npm run dev",
  "installCommand": "npm install"
}
```

### Complete List of Railway/Render Environment Variables

```bash
# Database
DATABASE_URL=postgresql://user:pass@host:port/db

# Authentication
JWT_SECRET=your-super-secret-random-string-at-least-32-characters
JWT_EXPIRES_IN=7d

# Application
NODE_ENV=production
PORT=3000
API_URL=https://your-api.railway.app
FRONTEND_URL=https://your-app.vercel.app

# File upload
UPLOAD_DIR=/app/uploads
MAX_UPLOAD_SIZE=10485760

# Email service (optional)
MAIL_HOST=smtp.163.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=your-email@163.com
MAIL_PASS=your-password
```

---

## Part Five: Deployment Verification

### 1. Check the database connection

```bash
# Check the logs on Railway/Render to confirm a successful database connection
# You should see output similar to:
# ✅ Prisma Client connected to the database
```

### 2. Check the API service

Visit: `https://your-api.railway.app/health` or `https://your-api.railway.app/api/users`

Expected response:
```json
{"message": "API is running"}
```
or 401 (authentication required)

### 3. Check the frontend

Visit: `https://your-app.vercel.app`

Confirm:
- [ ] The page loads normally
- [ ] You can log in/register
- [ ] It can call the API to fetch data
- [ ] File upload works

### 4. Initialize the database

After the first deployment, you need to run the database migration:

**Railway method:**
```bash
# Click "Open Shell" in the Railway panel
npx prisma migrate deploy
npx prisma db seed
```

**Local method:**
```bash
cd apps/api
DATABASE_URL="postgresql://..." npx prisma migrate deploy
DATABASE_URL="postgresql://..." npx prisma db seed
```

---

## Part Six: Cost Estimate

### Completely Free Plan

| Service | Free Quota | Sufficient? |
|------|---------|---------|
| Vercel frontend | 100GB traffic/month | ✅ Sufficient |
| Railway backend | $5 credit/month | ⚠️ May not be enough |
| Railway database | 1GB storage | ✅ Sufficient |

### Recommended Production Plan (about $10/month)

| Service | Plan | Price |
|------|------|------|
| Vercel frontend | Pro (optional) | $0-20/month |
| Railway backend | Standard | $7/month |
| Neon database | Free | $0/month |
| **Total** | | **about $7-27/month** |

---

## Part Seven: FAQ

### Q1: 404 after Railway deployment
**Solution:** Make sure the `Procfile` is configured correctly:
```
web: node dist/index.js
```

### Q2: Frontend cannot connect to the API
**Solution:** 
1. Check that the frontend environment variable `VITE_API_URL` is correct
2. Make sure the API service is running
3. Check the CORS configuration (the `FRONTEND_URL` environment variable)

### Q3: Database migration fails
**Solution:**
```bash
# Force reset the migration
npx prisma migrate resolve --applied "migration_name"
# Or regenerate the client
npx prisma generate
```

### Q4: File upload fails
**Solution:** 
Railway has an ephemeral filesystem; switching to cloud storage is recommended:
- Alibaba Cloud OSS
- Qiniu Cloud
- AWS S3

---

## Part Eight: CI/CD Automation

### GitHub Actions Configuration

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloud

on:
  push:
    branches: [main]

jobs:
  deploy-api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Deploy to Railway
        uses: railwayapp/railway-action@v1
        with:
          railway_token: ${{ secrets.RAILWAY_TOKEN }}

  deploy-web:
    runs-on: ubuntu-latest
    needs: deploy-api
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

---

## Quick Start Checklist

- [ ] GitHub repository created and code pushed
- [ ] Railway account registered
- [ ] Vercel account registered
- [ ] Database created, connection string copied
- [ ] API service deployed to Railway
- [ ] Frontend deployed to Vercel
- [ ] Environment variables configured correctly
- [ ] Database migration run
- [ ] Login/registration tested successfully
- [ ] File upload tested successfully

---

**Once you're ready, let me know and I'll help you execute the specific deployment steps!**
