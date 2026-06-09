# Rehab Assistant

A professional post-operative rehabilitation and fitness workout management platform, supporting both Chinese and English.

## 🌟 Features

### Admin Features
- 📋 Exercise library management (with image/video support)
- 🏥 Rehab plan template configuration
- 💪 Workout plan template configuration
- 📊 User management and data reports

### User Features
- 📧 Email registration and login
- 🏥 Surgery record management
- 📝 Personalized rehab plan generation
- ✅ Workout plan creation and checkin
- 📈 Progress tracking and reports

## 🛠️ Technology Stack

### Frontend
- **React 18** + TypeScript
- **Tailwind CSS** + shadcn/ui
- **React Router** v6
- **i18next** (internationalization)

### Backend
- **Node.js** + Express
- **Prisma ORM**
- **PostgreSQL**
- **JWT** authentication
- **bcryptjs** password encryption

### Development Tools
- **Docker Compose** containerization
- **tsx** TypeScript runtime
- **Vitest** testing framework

## 🚀 Quick Start

### 1. Prerequisites

- Node.js 20+
- Docker Desktop (for running PostgreSQL)

### 2. Installation Steps

```bash
# Clone the project
cd rehab-project

# Install dependencies
npm install

# Configure environment variables
# Copy apps/api/.env.example to apps/api/.env
# Copy apps/web/.env.example to apps/web/.env
```

### 3. Start the Database

```bash
# Start PostgreSQL using Docker Compose
docker compose up -d db

# Wait for the database to be ready
docker compose ps
```

### 4. Run Database Migrations

```bash
# Generate the Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate
```

### 5. Start the Development Servers

```bash
# Start both frontend and backend
npm run dev

# Or start them separately
npm run dev:api    # Backend API (http://localhost:3001)
npm run dev:web    # Frontend Web (http://localhost:3000)
```

## 📖 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description | Auth |
|------|------|------|------|
| POST | `/api/auth/register` | User registration | ❌ |
| POST | `/api/auth/login` | User login | ❌ |
| GET | `/api/auth/me` | Get current user | ✅ |
| POST | `/api/auth/logout` | User logout | ✅ |
| PUT | `/api/auth/profile` | Update user info | ✅ |

### Testing the API

```bash
# Using the provided test script (Windows)
cd apps/api
test-auth.bat

# Or test manually with curl
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test1234","name":"Test User"}'
```

## 📁 Project Structure

```
rehab-project/
├── apps/
│   ├── api/              # Backend API
│   │   ├── src/
│   │   │   ├── controllers/   # Controllers
│   │   │   ├── middleware/    # Middleware
│   │   │   ├── routes/        # Routes
│   │   │   ├── utils/         # Utility functions
│   │   │   └── index.ts       # Entry point
│   │   ├── prisma/            # Database schema
│   │   └── test-auth.bat      # API test script
│   │
│   └── web/              # Frontend Web
│       ├── src/
│       │   ├── components/    # UI components
│       │   ├── hooks/         # React Hooks
│       │   ├── lib/           # Utility libraries
│       │   ├── pages/         # Pages
│       │   └── App.tsx        # Main application
│       └── .env               # Environment variables
│
├── rehab/              # Rehab materials
├── exercise/           # Exercise materials
├── docker-compose.yml  # Docker configuration
├── SETUP.md           # Detailed setup guide
└── STATUS.md          # Development progress
```

## 📝 Development Commands

```bash
# Development
npm run dev              # Start both frontend and backend
npm run dev:api          # Start backend only
npm run dev:web          # Start frontend only

# Database
npm run db:generate      # Generate the Prisma client
npm run db:migrate       # Run database migrations
npm run db:studio        # Open Prisma Studio

# Build
npm run build            # Build all projects
npm run build:api        # Build backend only
npm run build:web        # Build frontend only

# Test
npm run test             # Run tests
```

## 📄 License

MIT

## 🤝 Contributing

Contributions, bug reports, and suggestions are welcome!

---

**Development Progress**: Authentication system completed ✅

See [STATUS.md](./STATUS.md) for the full development progress report.
