# ZTR Motors — Phase 1: Frontend + Backend Foundation

Welcome to the **ZTR Motors** codebase. This repository contains the public-facing luxury automotive customer website and its supporting REST backend architecture.

## Repository Overview

```
ZTR Motors/
├── frontend/               # Next.js 14+ customer website with RTL/LTR, i18n, Tailwind CSS
├── backend/                # NestJS modular monolith REST API with Prisma ORM & PostgreSQL
├── docs/                   # Architectural blueprints, setup guides, testing, and decision logs
│   ├── ARCHITECTURE.md     # High-level system architecture and domain models
│   ├── DEVELOPMENT_SETUP.md# Local environment setup and onboarding guide
│   ├── TESTING.md          # Testing strategy, frameworks, and execution guide
│   └── DECISION_LOG.md     # Technical decisions and design trade-offs
├── docker-compose.yml      # Local PostgreSQL 16 database definition
├── .env.example            # Safe environment template
├── .gitignore              # Monorepo-level git ignore rules
└── package.json            # Monorepo orchestration scripts
```

## Technology Stack

### Frontend (`frontend/`)
- **Framework**: Next.js (App Router)
- **Language**: TypeScript with strict mode
- **Styling**: Tailwind CSS with custom automotive design tokens (midnight obsidian, carbon, metallic gold)
- **Internationalization**: `next-intl` supporting English (`en`, LTR) and Arabic (`ar`, RTL)
- **Validation**: Zod for client-side and form schemas
- **Testing**: Vitest + React Testing Library (Unit) and Playwright foundation (E2E)

### Backend (`backend/`)
- **Framework**: NestJS (Modular Monolith)
- **Language**: TypeScript with strict mode
- **Persistence**: Prisma ORM with PostgreSQL
- **API Documentation**: OpenAPI / Swagger (`/api/docs`)
- **Validation**: `class-validator` and `class-transformer` (with Zod support)
- **Domain Modules**:
  - `health`: Service liveness and readiness probes
  - `vehicles`: Inventory discovery, filters, and vehicle details
  - `brands`: Automotive manufacturer listings and profiles
  - `inquiries`: Customer interest and lead capture
  - `appointments`: Test drive and showroom consultation booking
- **Testing**: Jest (Unit) and Supertest (E2E integration)

## Quick Start

### 1. Requirements
- Node.js >= 20 (v22.x recommended)
- npm >= 10
- PostgreSQL 16 (or Docker Desktop)

### 2. Environment Configuration
Copy `.env.example` into `backend/.env` and `frontend/.env.local`:
```bash
cp .env.example backend/.env
cp .env.example frontend/.env.local
```

### 3. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 4. Run Development Servers
In two separate terminals:
```bash
# Terminal 1: Backend (http://localhost:4000)
npm run dev:backend

# Terminal 2: Frontend (http://localhost:3000)
npm run dev:frontend
```

For detailed documentation, refer to [docs/DEVELOPMENT_SETUP.md](file:///c:/Users/Future-Store/Desktop/ZTR%20Motors/docs/DEVELOPMENT_SETUP.md).
