# Cloud Platform Deployment Quick Start

## Preparation

1. **Install the necessary tools**
   ```bash
   # Install Vercel CLI
   npm install -g vercel
   
   # Install Railway CLI
   npm install -g @railway/cli
   ```

2. **Register accounts**
   - [Vercel](https://vercel.com) - Log in with your GitHub account
   - [Railway](https://railway.app) - Log in with your GitHub account

## Deployment Steps

### 1. Push code to GitHub

```bash
cd /d/claude/rehab-project

git init
git add .
git commit -m "Prepare for cloud deployment"

# Replace with your GitHub repository
git remote add origin https://github.com/YOUR_USERNAME/rehab-project.git
git push -u origin main
```

### 2. Deploy the database (Railway)

1. Visit [Railway](https://railway.app)
2. Click "New Project" → "Provision PostgreSQL"
3. Wait for creation to complete, then click the database card
4. Go to the "Data" tab and copy the connection string (format: `postgresql://user:pass@host:port/db`)

### 3. Deploy the API (Railway)

1. On the Railway project page, click "New" → "GitHub Repo"
2. Select the `rehab-project` repository
3. Click "Deploy"
4. After successful deployment, click the service card to enter the details
5. Click "Variables" and add the following environment variables:

   ```
   DATABASE_URL=postgresql://...  (copied from step 2)
   JWT_SECRET=your-secret-key-min-32-characters
   JWT_EXPIRES_IN=7d
   NODE_ENV=production
   PORT=3000
   UPLOAD_DIR=/app/uploads
   MAX_UPLOAD_SIZE=10485760
   ```

6. Record the domain Railway assigns (e.g.: `https://your-api.railway.app`)

### 4. Deploy the frontend (Vercel)

1. Visit [Vercel](https://vercel.com)
2. Click "Add New Project"
3. Import the GitHub repository `rehab-project`
4. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `apps/web`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

5. Add environment variables:
   ```
   VITE_API_URL=https://your-api.railway.app  (obtained from step 3)
   ```

6. Click "Deploy"
7. After successful deployment, record the domain Vercel assigns (e.g.: `https://your-app.vercel.app`)

### 5. Update the API environment variables

Go back to Railway and add/update the following environment variables:

```
FRONTEND_URL=https://your-app.vercel.app  (obtained from step 4)
API_URL=https://your-api.railway.app      (obtained from step 3)
```

### 6. Run the database migration

In Railway:
1. Click the API service card
2. Click "Open Shell"
3. Run:
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

### 7. Create an admin account

Run in the Railway Shell:
```bash
node scripts/create-admin.js
```

If there is no script, you can create it manually in the database, or register and then manually elevate the privileges.

---

## Verify the Deployment

### Check the API

```bash
# Access the health check endpoint
curl https://your-api.railway.app/health

# Should return: {"message": "API is running"} or 401
```

### Check the frontend

Visit `https://your-app.vercel.app`

### Test the features

- [ ] User registration
- [ ] User login
- [ ] Create a plan
- [ ] File upload

---

## Follow-up Operations

### View logs

```bash
# Railway API logs
railway logs

# Vercel frontend logs
vercel logs
```

### Redeploy

```bash
# Railway
railway up

# Vercel
vercel --prod
```

### Custom domain

**Vercel:**
1. Go to project settings → Domains
2. Add your domain
3. Configure DNS as instructed

**Railway:**
1. Go to service settings → Networking
2. Click "Generate Domain" or add a custom domain

---

## Troubleshooting

### API cannot connect to the database
- Check that `DATABASE_URL` is correct
- Make sure the database is running

### Frontend cannot call the API
- Check that `VITE_API_URL` is correct
- Check the CORS configuration (`FRONTEND_URL`)

### Build fails
```bash
# Test the build locally
cd apps/api && npm run build
cd apps/web && npm run build
```

---

## Cost Estimate

| Service | Free Quota | Paid Plan |
|------|---------|---------|
| Railway | $5/month | From $7/month |
| Vercel | 100GB/month | From $20/month |
| **Total** | **Basically free** | **about $7-27/month** |

---

## Environment Variable Reference

### API (Railway)

| Variable | Required | Description |
|------|------|------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | Random string of 32+ characters |
| `JWT_EXPIRES_IN` | | Token validity period, default 7d |
| `NODE_ENV` | | production |
| `PORT` | | Railway assigns automatically |
| `API_URL` | | API address |
| `FRONTEND_URL` | | Frontend address (CORS) |
| `UPLOAD_DIR` | | /app/uploads |
| `MAX_UPLOAD_SIZE` | | 10485760 (10MB) |
| `MAIL_*` | | Email service (optional) |

### Web (Vercel)

| Variable | Required | Description |
|------|------|------|
| `VITE_API_URL` | ✅ | API address |

---

**Once you're ready, proceed to the next deployment step!**
