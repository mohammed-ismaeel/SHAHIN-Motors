<div align="center">

# ZTR Motors

**Bilingual Automotive Showroom Platform & Modular REST API**

[![Next.js](https://img.shields.io/badge/Next.js-14.2-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18.3-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![NestJS](https://img.shields.io/badge/NestJS-10.4-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![next-intl](https://img.shields.io/badge/i18n-EN_%7C_AR_(RTL)-101216?style=flat-square)](https://next-intl-docs.vercel.app/)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Overview](#api-overview)
- [Database Overview](#database-overview)
- [Localization](#localization)
- [Testing](#testing)
- [Current Project Scope](#current-project-scope)
- [Roadmap](#roadmap)
- [Security Notes](#security-notes)
- [License](#license)

---

## Overview

**ZTR Motors** is the Phase 1 foundation of an automotive showroom web platform built to present luxury sedans, SUVs, family vehicles, and performance sports cars with bilingual **English (LTR)** and **Arabic (RTL)** support.

The repository houses two decoupled TypeScript applications:

- **`frontend/`**: A public-facing customer storefront powered by Next.js App Router, Tailwind CSS, and `next-intl`, offering server-rendered inventory discovery, vehicle detail views, manufacturer pages, and concierge lead-capture workflows.
- **`backend/`**: A NestJS modular monolith REST API backed by PostgreSQL 16 and Prisma ORM, providing public catalog queries, publication governance, Swagger OpenAPI documentation, and customer inquiry/appointment persistence.

**Intended Users (Current Phase):** Prospective showroom visitors browsing vehicle inventory, exploring automotive marques, submitting vehicle inquiries, and requesting test drives, showroom consultations, or trade-in valuations.

---

## Key Features

- **Inventory Browsing & Filtering**: Paginated vehicle catalog (`/inventory`) supporting search across brand, model, and trim, plus filters for brand, body style, powertrain, transmission, availability status (`AVAILABLE` / `RESERVED`), model year range, price range, and sorting (`created_desc`, `price_asc`, `price_desc`, `year_desc`) synchronized with URL query parameters.
- **Vehicle Detail & Media Gallery**: Dedicated vehicle pages (`/inventory/[id]`) featuring a keyboard-accessible multi-image gallery with primary-image ordering and fallback states, localized descriptions (`descriptionEn` / `descriptionAr`), technical specifications grid, custom JSON specification rendering, and "Price on Request" support.
- **Publication Governance**: Public vehicle endpoints enforce `isPublished: true`, exclude `SOLD` inventory, and strip `vin` values from API responses.
- **Brand Directory & Allocation Views**: Searchable manufacturer directory (`/brands`) and per-marque vehicle pages (`/brands/[slug]`) backed by live inventory queries.
- **Customer Vehicle Inquiries**: Accessible modal inquiry workflow on vehicle detail pages submitting to `POST /api/v1/inquiries` with preferred contact channel (`EMAIL`, `PHONE`, `WHATSAPP`), client-side honeypot filtering, and duplicate-submission protection (10-second timeout without automatic retries).
- **Showroom Appointment Requests**: Consultation booking module on the home page submitting to `POST /api/v1/appointments` for showroom consultations, test drives, and trade-in valuations, with optional vehicle association and explicit pending-confirmation semantics.
- **Informational Showroom Pages**: Localized `/services` (including special/fleet order guidance), `/about`, `/faq` (interactive accordion), and `/contact` pages.
- **Bilingual EN / AR Localization**: Full route-based localization (`/en/...` and `/ar/...`) with automatic `dir="ltr"` / `dir="rtl"` switching, `Inter` and `Cairo` typography, and mirrored layouts/icons.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js `14.2.18` (App Router), React `18.3.1`, TypeScript `5.x` (`strict: true`), Tailwind CSS `3.4`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` |
| **Internationalization** | `next-intl` `3.x` (`en` LTR & `ar` RTL routing and JSON message catalogs) |
| **Backend** | NestJS `10.4` (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/config`), TypeScript `5.x` (`strict: true`), RxJS `7.8` |
| **Validation & API Docs** | `class-validator`, `class-transformer`, `zod` (environment validation), `@nestjs/swagger` / `swagger-ui-express` |
| **Database & ORM** | PostgreSQL `16` (`postgres:16-alpine` via Docker Compose), Prisma ORM `5.22` (`@prisma/client`) |
| **Testing** | Backend: Jest `29.7`, `ts-jest`, Supertest `7.x` · Frontend: Vitest `1.6`, React Testing Library `15.0`, `@testing-library/jest-dom`, `jsdom`, Playwright `1.x` (smoke foundation) |
| **Tooling** | ESLint `8.57`, Prettier `3.x`, npm script orchestration |

---

## Architecture

ZTR Motors uses an isolated two-application monorepo orchestrated from the root `package.json` via `npm --prefix`. Next.js Server Components pre-fetch public data from the NestJS REST API with Incremental Static Regeneration (ISR) revalidation, while interactive Client Components communicate directly with the API for dynamic filtering, inquiry submission, and appointment requests.

```mermaid
flowchart LR
    Browser["Customer Browser<br/>(EN LTR / AR RTL)"]
    NextApp["Next.js 14 App Router<br/>(frontend/)"]
    NestAPI["NestJS Modular Monolith<br/>/api/v1 (backend/)"]
    Modules["Domain Modules:<br/>Health · Brands · Vehicles<br/>Inquiries · Appointments"]
    Swagger["OpenAPI / Swagger<br/>/api/docs"]
    Prisma["Prisma ORM Client"]
    Postgres[("PostgreSQL 16")]

    Browser -->|"HTTPS / SSR & Client Navigation"| NextApp
    Browser -->|"Client Filter & Form POSTs (JSON)"| NestAPI
    NextApp -->|"Server Fetch / ISR (JSON)"| NestAPI
    NestAPI --> Modules
    NestAPI --> Swagger
    Modules --> Prisma
    Prisma --> Postgres
```

Additional architectural documentation is available in:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DECISION_LOG.md](docs/DECISION_LOG.md)
- [docs/DEVELOPMENT_SETUP.md](docs/DEVELOPMENT_SETUP.md)
- [docs/TESTING.md](docs/TESTING.md)

---

## Project Structure

```text
ZTR Motors/
├── backend/                     # NestJS modular monolith REST API
│   ├── prisma/
│   │   ├── migrations/          # PostgreSQL SQL migrations
│   │   ├── schema.prisma        # Data models, enums, relations, and indexes
│   │   └── seed.ts              # Guarded non-production development fixture seeder
│   ├── src/
│   │   ├── common/              # Global HttpExceptionFilter, LoggingInterceptor, TransformInterceptor
│   │   ├── config/              # Config loader and Zod environment validation
│   │   ├── modules/             # Domain modules: appointments, brands, health, inquiries, vehicles
│   │   ├── prisma/              # Global PrismaModule and PrismaService
│   │   ├── app.module.ts        # Root NestJS module
│   │   └── main.ts              # Bootstrap, CORS, ValidationPipe, and Swagger setup
│   └── test/                    # Supertest API integration tests
├── frontend/                    # Next.js 14 App Router customer website
│   ├── e2e/                     # Playwright E2E smoke tests
│   ├── messages/                # Translation catalogs (en.json, ar.json)
│   ├── public/                  # Static assets (brand logo)
│   └── src/
│       ├── app/[locale]/        # Localized App Router pages and layouts
│       ├── components/          # Feature & UI components (brand, common, consultation, faq, inventory, services, ui, vehicle-detail)
│       ├── i18n/                # next-intl routing and request configuration
│       ├── lib/                 # API clients, Zod env config, metadata sanitizer, class utilities
│       └── middleware.ts        # Locale detection and routing middleware
├── docs/                        # Architecture, ADR, setup, and testing guides
├── docker-compose.yml           # Local PostgreSQL 16 service definition
├── .env.example                 # Root environment template
└── package.json                 # Monorepo orchestration scripts
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.x`
- **npm** `>= 10.x`
- **PostgreSQL 16** (via Docker / Docker Compose or a local PostgreSQL installation)

### 1. Install Dependencies

`frontend/` and `backend/` maintain independent `package.json` and lockfiles:

```bash
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 2. Configure Environment Files

Create local environment files from the templates (never commit real `.env` or `.env.local` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Update `backend/.env` and `frontend/.env.local` with your local PostgreSQL credentials and URLs.

### 3. Start PostgreSQL and Apply Migrations

Using Docker Compose from the repository root:

```bash
npm run db:up
npm run db:status
```

Generate the Prisma client and apply migrations in `backend/`:

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
```

*(Optional, non-production only)* Seed sample `[DEV-TEST]` brands and vehicles. The seed script requires `NODE_ENV` not equal to `production` and `ALLOW_DEV_SEED="true"`:

```bash
# Example on macOS/Linux
ALLOW_DEV_SEED=true npm run prisma:seed

# Example in PowerShell
$env:ALLOW_DEV_SEED="true"; npm run prisma:seed
```

> **Windows / TLS Note:** If `npm install` or `prisma generate` fails to download Prisma engine binaries due to network TLS interruptions, see the manual binary workaround in [docs/DEVELOPMENT_SETUP.md](docs/DEVELOPMENT_SETUP.md#7-troubleshooting-prisma-engine-download-fails-econnreset).

### 4. Run Local Development Servers

Start the backend API (`http://localhost:4000`) and frontend web app (`http://localhost:3000`) in separate terminals from the repository root:

```bash
# Terminal 1: NestJS Backend API
npm run dev:backend

# Terminal 2: Next.js Customer Website
npm run dev:frontend
```

- **Frontend (English LTR):** `http://localhost:3000/en`
- **Frontend (Arabic RTL):** `http://localhost:3000/ar`
- **Backend REST API:** `http://localhost:4000/api/v1`
- **Swagger OpenAPI Docs:** `http://localhost:4000/api/docs`

### Additional Root & Build Scripts

```bash
npm run typecheck   # Run tsc --noEmit in backend and frontend
npm run lint        # Run ESLint in backend and frontend
npm run build       # Build backend (dist/) and frontend (.next/)
npm run db:down     # Stop Docker Compose PostgreSQL service
```

---

## Environment Variables

### Backend (`backend/.env`)

Validated on startup by [`backend/src/config/env.validation.ts`](backend/src/config/env.validation.ts):

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `4000` | HTTP port for the NestJS server |
| `NODE_ENV` | No | `development` | Runtime mode (`development`, `production`, `test`) |
| `API_PREFIX` | No | `/api/v1` | Global route prefix for REST endpoints |
| `CORS_ORIGIN` | No | `http://localhost:3000` | Comma-separated allowed CORS origin(s) |
| `DATABASE_URL` | Recommended | Localhost dev fallback in schema | PostgreSQL URI: `postgresql://<USER>:<PASSWORD>@<HOST>:<PORT>/<DB>?schema=public` |
| `ALLOW_DEV_SEED` | Seed only | Unset | Must be `true` (and `NODE_ENV !== production`) to run `prisma/seed.ts` |

### Docker Compose (`.env` at root, optional)

Used by `docker-compose.yml`:

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_USER` | Local dev default in `docker-compose.yml` | PostgreSQL container username |
| `POSTGRES_PASSWORD` | Local dev default in `docker-compose.yml` | PostgreSQL container password |
| `POSTGRES_DB` | `ztr_motors` | PostgreSQL database name |
| `POSTGRES_PORT` | `5432` | Host port mapped to container port `5432` |

### Frontend (`frontend/.env.local`)

Validated by [`frontend/src/lib/env.ts`](frontend/src/lib/env.ts):

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | No | `http://localhost:3000` | Public base URL of the Next.js application |
| `NEXT_PUBLIC_API_URL` | **Yes in production** | `http://localhost:4000/api/v1` (dev/test only) | Base URL of the backend REST API |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | No | `en` | Default locale (`en` or `ar`) |
| `PLAYWRIGHT_TEST_BASE_URL` | E2E only | `http://localhost:3000` | Target base URL for Playwright E2E runs |

---

## API Overview

- **Base Path:** `/api/v1` (configurable via `API_PREFIX`)
- **Interactive Docs:** `/api/docs` (Swagger / OpenAPI)
- **Response Envelope:** Successful responses are wrapped as `{ success: true, data, timestamp }` by `TransformInterceptor`; errors are formatted as `{ success: false, statusCode, timestamp, path, error }` by `HttpExceptionFilter`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Returns service status (`ok` / `degraded`), uptime, PostgreSQL health, and API version. |
| `GET` | `/api/v1/brands` | Public | Lists automotive brands ordered by name with vehicle counts; supports `country` and `search` filters. |
| `GET` | `/api/v1/brands/:slug` | Public | Retrieves a single brand profile by slug with up to 6 `AVAILABLE` vehicles. |
| `GET` | `/api/v1/vehicles` | Public | Returns paginated published vehicles (`AVAILABLE` / `RESERVED` only, `vin` omitted) with multi-attribute filters and sorting. |
| `GET` | `/api/v1/vehicles/:id` | Public | Returns full public profile and gallery for a single published, non-`SOLD` vehicle (`vin` omitted); `404` otherwise. |
| `POST` | `/api/v1/inquiries` | Public | Creates a customer inquiry (`PENDING` status) optionally linked to a valid `vehicleId`. |
| `POST` | `/api/v1/appointments` | Public | Creates a showroom consultation, test drive, or trade-in valuation request (`REQUESTED` status). |

---

## Database Overview

Data persistence is defined in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma) for PostgreSQL 16:

| Model | Purpose | Key Relationships |
|---|---|---|
| `Brand` | Automotive manufacturers (`name`, `slug`, `country`, `logoUrl`, `description`) | Has many `Vehicle` (`ON DELETE RESTRICT`) |
| `Vehicle` | Inventory records with pricing, `isPriceOnRequest`, `isPublished`, specs, `specifications` (JSON), `descriptionEn`/`descriptionAr`, and `vin` | Belongs to `Brand`; has many `VehicleImage`, `Inquiry`, `Appointment` |
| `VehicleImage` | Ordered vehicle gallery images (`url`, `altText`, `isPrimary`, `sortOrder`) | Belongs to `Vehicle` (`ON DELETE CASCADE`) |
| `Inquiry` | Customer lead submissions (`customerName`, `email`, `phone`, `message`, `preferredContactMethod`, `status`) | Optional `Vehicle` (`ON DELETE SET NULL`) |
| `Appointment` | Consultation/test-drive/trade-in requests (`type`, `appointmentDate`, `timeSlot`, `notes`, `status`) | Optional `Vehicle` (`ON DELETE SET NULL`) |

**Defined Enums:** `VehicleStatus` (`AVAILABLE`, `RESERVED`, `SOLD`), `FuelType` (`PETROL`, `DIESEL`, `HYBRID`, `ELECTRIC`), `Transmission` (`AUTOMATIC`, `MANUAL`, `DUAL_CLUTCH`), `BodyType` (`SEDAN`, `COUPE`, `SUV`, `CABRIOLET`, `SUPERCAR`), `InquiryStatus` (`PENDING`, `CONTACTED`, `RESOLVED`), `AppointmentType` (`TEST_DRIVE`, `SHOWROOM_CONSULTATION`, `TRADE_IN_VALUATION`), `AppointmentStatus` (`REQUESTED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`).

---

## Localization

Internationalization is implemented with `next-intl` and localized URL prefixes (`localePrefix: 'always'`):

- **Supported Locales**: English (`en`, default) and Arabic (`ar`).
- **Routing & Middleware**: [`frontend/src/middleware.ts`](frontend/src/middleware.ts) routes `/` and `/(ar|en)/:path*` to `frontend/src/app/[locale]/...`.
- **Direction & Typography**: [`frontend/src/app/[locale]/layout.tsx`](frontend/src/app/[locale]/layout.tsx) injects `<html lang={locale} dir={dir}>` (`dir="rtl"` for `ar`, `dir="ltr"` for `en`) and applies `Cairo` for Arabic and `Inter` for English, paired with Tailwind `rtl:` utility variants across components.
- **Translation Catalogs**: [`frontend/messages/en.json`](frontend/messages/en.json) and [`frontend/messages/ar.json`](frontend/messages/ar.json) provide localized UI copy across all pages and forms.

---

## Testing

| Scope | Framework | Command | Notes |
|---|---|---|---|
| **All Unit Tests** | Jest + Vitest | `npm run test` | Runs backend Jest unit tests followed by frontend Vitest unit tests |
| **Backend Unit** | Jest (`ts-jest`) | `npm run test:backend` | Service & controller specs (`*.spec.ts`) using mocked `PrismaService` |
| **Backend E2E** | Jest + Supertest | `npm run test:e2e:backend` | HTTP pipeline tests (`backend/test/app.e2e-spec.ts`) using mocked `PrismaService` |
| **Frontend Unit** | Vitest + RTL | `npm run test:frontend` | Component, route, and API client tests (`*.test.ts(x)`) in `jsdom` |
| **Frontend E2E** | Playwright | `npm run test:e2e:frontend` | Browser smoke suite (`frontend/e2e/smoke.spec.ts`) verifying `/en`, `/ar`, and language switching |

Additional coverage scripts are available inside each package (`npm --prefix backend run test:cov` and `npm --prefix frontend run test:coverage`).

---

## Current Project Scope

The current repository represents **Phase 1 (Public Customer Foundation)**:

- **Implemented**: Public customer storefront (`en`/`ar`), read-only vehicle and brand discovery endpoints, customer inquiry and appointment request submission endpoints, Prisma schema/migrations, and guarded dev seeding.
- **Not Implemented in Phase 1**:
  - User/staff authentication, sessions, or RBAC guards
  - Admin dashboard or back-office CRM UI
  - Backend create/update/delete endpoints for brands, vehicles, or vehicle images
  - Workflow endpoints for updating inquiry/appointment statuses
  - Automated email, SMS, or WhatsApp notification dispatch
  - Media/image upload storage pipeline

---

## Roadmap

Potential future phases (not yet implemented in code):

- **Admin & Inventory Management**: Role-protected administrative endpoints and back-office interface for managing brands, vehicles, image uploads, publication state, and `SOLD` transitions.
- **Authentication & RBAC**: JWT/session authentication and role-based access control for showroom staff and administrators.
- **Lead & Appointment Workflows**: CRM status management (`PENDING -> CONTACTED -> RESOLVED`, `REQUESTED -> CONFIRMED -> COMPLETED/CANCELLED`), conflict-checked scheduling, and concierge notifications.
- **Full Localization Coverage**: Multilingual brand metadata in the database and localization of remaining static labels.

---

## Security Notes

- **Secrets & Environment Files**: Never commit `.env`, `.env.local`, or real database credentials. Use `.env.example` templates and set strong, unique credentials in any shared or production environment.
- **Development Seed Guard**: `backend/prisma/seed.ts` refuses to run if `NODE_ENV === 'production'` or `ALLOW_DEV_SEED !== 'true'`.
- **Production Hardening Checklist (Not Yet Configured)**:
  - Ensure `DATABASE_URL` is explicitly set in production (do not rely on local fallback values in `env.validation.ts` or `docker-compose.yml`).
  - Add API rate limiting (e.g., `@nestjs/throttler`), HTTP security headers (e.g., `helmet`), and server-side anti-spam checks on `POST /api/v1/inquiries` and `POST /api/v1/appointments`.
  - Gate `/api/docs` Swagger exposure in production environments.
  - Restrict `images.remotePatterns` in `frontend/next.config.mjs` to trusted media domains before production deployment.
  - Review `GET /api/v1/brands/:slug` (`BrandsService.findBySlug`) to enforce `isPublished: true` and `vin` omission consistently with `VehiclesService`.

---

## License

No `LICENSE` file is currently provided in this repository. The workspace `package.json` manifests (`package.json`, `backend/package.json`, and `frontend/package.json`) declare `"license": "UNLICENSED"` and `"private": true`.
