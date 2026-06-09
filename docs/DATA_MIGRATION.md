# Data Migration Guide - Local to Deployment Environment

## Overview

This guide helps you migrate data created in your local development database (admins, exercises, rehabilitation templates, etc.) to the deployment environment (Railway + PostgreSQL).

---

## Method 1: Seed File Export/Import (Recommended)

Suitable for: fixed data such as admin accounts, base exercises, rehabilitation templates, etc.

### Step 1: Export Data

Run in the local environment:

```bash
cd /d/claude/rehab-project/apps/api
npx tsx scripts/export-seed.ts
```

**Example output:**
```
📦 Starting data export...

Exporting admin accounts...
  ✅ Exported 1 admin
Exporting exercises...
  ✅ Exported 15 exercises
Exporting rehabilitation templates...
  ✅ Exported 3 rehabilitation templates
Exporting fitness templates...
  ✅ Exported 2 fitness templates

==================================================
✅ Data export complete!
==================================================
📁 File location: D:\claude\rehab-project\apps\api\prisma\seed-data.json
```

### Step 2: Check the Export File

Open `apps/api/prisma/seed-data.json` and confirm the data is correct:

```json
{
  "exportedAt": "2026-04-02T12:00:00.000Z",
  "admins": [
    {
      "id": "xxx",
      "email": "admin@localhost",
      "name": "Admin",
      "passwordHash": "$2a$10$xxx...",
      "languagePreference": "ZH"
    }
  ],
  "exercises": [...],
  "rehabTemplates": [...],
  "fitnessTemplates": [...]
}
```

### Step 3: Commit to Git

```bash
git add apps/api/prisma/seed-data.json
git add apps/api/prisma/seed.ts
git add apps/api/scripts/export-seed.ts
git commit -m "Add base data seed file"
git push origin main
```

### Step 4: Run the Seed Import on Railway

**Option A: Via Railway Shell (recommended)**

1. Visit [Railway](https://railway.app)
2. Go to your project → API service
3. Click "Open Shell"
4. Run:
   ```bash
   npx prisma db seed
   ```

**Option B: Run locally (specifying the remote database)**

```bash
cd /d/claude/rehab-project/apps/api

# Set the Railway database connection
set DATABASE_URL=postgresql://user:pass@host.railway.app:port/db

# Run the seed import
npx prisma db seed
```

### Step 5: Verify the Data

Log in to the frontend of the deployment environment and check:
- Whether the admin can log in
- Whether the exercise list is displayed
- Whether the rehabilitation templates are available

---

## Method 2: Manually Create an Admin

If you only need to create an admin account:

### Run in Railway Shell

```bash
cd /d/claude/rehab-project/apps/api

# Run the admin initialization script
npx tsx scripts/init-admin.ts
```

If there is no `init-admin.ts` script, you can create one directly with Node.js:

```bash
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createAdmin() {
  const passwordHash = await bcrypt.hash('admin123', 10);
  
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Admin',
      passwordHash: passwordHash,
      role: 'ADMIN',
    },
  });
  
  console.log('✅ Admin created successfully!');
  console.log('   Email: admin@example.com');
  console.log('   Password: admin123');
}

createAdmin().finally(() => prisma.\$disconnect());
"
```

---

## Method 3: Database Backup/Restore (full migration)

Suitable for: full migration of the entire database (including user data, check-in records, etc.)

### Step 1: Export Data from Local

```bash
# Export using pg_dump
pg_dump "postgresql://localhost:5432/rehab_db" > backup.sql
```

### Step 2: Modify the SQL File

Edit `backup.sql` to delete or modify local-specific configuration.

### Step 3: Import to Railway

```bash
# Get the Railway database connection
railway connect

# Import the data
psql "postgresql://user:pass@host.railway.app:port/db" < backup.sql
```

**Note:** This method overwrites the target database; use with caution.

---

## FAQ

### Q1: Data is duplicated after seed file import
**Solution:** The seed script already includes deduplication logic; it skips data that already exists. To force an overwrite, clear the database first:
```bash
npx prisma db push --force-reset
npx prisma db seed
```

### Q2: Import fails with "Cannot find module"
**Solution:** Make sure dependencies are installed:
```bash
npm install
npm install -D @types/bcryptjs
```

### Q3: Image URL cannot be accessed
**Solution:** If you used Cloudinary, make sure the environment variables are configured:
```bash
# Railway Variables
CLOUDINARY_CLOUD_NAME=xxx
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx
```

### Q4: Password cannot be used
**Solution:** Passwords are stored encrypted and cannot be copied directly. You need to recreate the admin in the deployment environment:
```bash
npx tsx scripts/init-admin.ts
```

---

## Data Export/Import Flow

```
┌─────────────────────────────────────────────────────────┐
│  Local Development Environment                          │
│                                                         │
│  1. npx tsx scripts/export-seed.ts                      │
│     ↓                                                   │
│  Generates prisma/seed-data.json                        │
│                                                         │
│  2. git add prisma/seed-data.json                       │
│     git push origin main                                │
│                                                         │
│  3. Push to GitHub                                      │
└─────────────────────────────────────────────────────────┘
                         │
                         │ GitHub
                         ▼
┌─────────────────────────────────────────────────────────┐
│  Railway Deployment Environment                         │
│                                                         │
│  4. Railway auto-deploys                                │
│                                                         │
│  5. Railway Shell: npx prisma db seed                   │
│     ↓                                                   │
│  Imports data into PostgreSQL                           │
│                                                         │
│  6. Verify: visit the frontend, check the data          │
└─────────────────────────────────────────────────────────┘
```

---

## Best Practices

### 1. Export the Seed File Regularly
Each time you add a new exercise or template locally, re-export:
```bash
npx tsx scripts/export-seed.ts
git commit -m "Update seed data"
```

### 2. Separate Fixed Data and User Data
- **Use the seed file for fixed data**: admins, exercises, templates
- **Do not commit user data**: user accounts, check-in records, body data

### 3. Use Git to Manage the Seed File
```bash
# .gitignore should not include seed-data.json
# Let it go into version control
git add prisma/seed-data.json
git commit -m "Update base data"
```

### 4. Post-Deployment Verification Checklist
- [ ] Admin can log in
- [ ] Exercise list is displayed
- [ ] Rehabilitation templates are available
- [ ] Image URLs are accessible
- [ ] The plan creation feature works

---

## Quick Command Reference

```bash
# Export data
npx tsx scripts/export-seed.ts

# Import seed data locally
DATABASE_URL="postgresql://localhost:5432/rehab_db" npx prisma db seed

# Import on Railway
railway run npx prisma db seed

# View the Railway database URL
railway variables get DATABASE_URL

# Reset and import
npx prisma db push --force-reset
npx prisma db seed
```

---

## Related Files

| File | Description |
|------|------|
| `scripts/export-seed.ts` | Data export script |
| `prisma/seed.ts` | Seed import script |
| `prisma/seed-data.json` | Seed data file |

---

**Need help?** Check the related docs or run `npx tsx scripts/export-seed.ts --help` for more information.
