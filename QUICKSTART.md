# Quick Start Guide

## Prerequisites

- Node.js 20+
- npm or pnpm
- Docker (optional, for the database)

## First Run

### 1. Install dependencies

```bash
# In the project root directory
npm install

# Or specify pnpm
pnpm install
```

### 2. Configure environment variables

```bash
# Copy the environment variable file
cp .env.example .env

# Edit the .env file, filling in the email service and other configuration
```

### 3. Start the database

```bash
# Start PostgreSQL using Docker
docker compose up -d db

# Wait for the database to be ready
docker compose logs db
```

### 4. Run the database migration

```bash
# Enter the API directory
cd apps/api

# Generate the Prisma client
npx prisma generate

# Run the migration
npx prisma migrate dev --name init

# (Optional) Add seed data
npm run db:seed
```

### 5. Start the development server

```bash
# Return to the project root directory
cd ../..

# Start all services (frontend + backend)
npm run dev
```

Or start them separately:

```bash
# Terminal 1 - Start the backend
cd apps/api
npm run dev

# Terminal 2 - Start the frontend
cd apps/web
npm run dev
```

## Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- API health check: http://localhost:3001/health

## Run Tests

```bash
# Run all tests
npm test

# Run frontend tests
cd apps/web && npm test

# Run backend tests
cd apps/api && npm test

# Generate coverage report
npm run test:ci
```

## FAQ

### Port is occupied

If port 3000 or 3001 is occupied, modify the corresponding configuration:
- Frontend: modify the `dev` script in `apps/web/package.json`
- Backend: modify `PORT` in `.env`

### Database connection fails

Check whether Docker is running:
```bash
docker compose ps
```

Restart the database:
```bash
docker compose restart db
```

### Prisma client is outdated

Regenerate the Prisma client:
```bash
cd apps/api
npx prisma generate
```

## Next Steps

1. Create an admin account
2. Add exercise data
3. Create rehab plan templates
4. Test user registration and login
