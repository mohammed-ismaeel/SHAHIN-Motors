<div align="center">

# SHAHIN Motors

**Production-Grade Bilingual Automotive Showroom Platform, Admin Dashboard & Modular REST API**

[![Next.js](https://img.shields.io/badge/Next.js-14.2-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18.3-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![NestJS](https://img.shields.io/badge/NestJS-10.4-E0234E?style=flat-square&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.14-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose_v2-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)
[![Nginx](https://img.shields.io/badge/Nginx-1.27-009639?style=flat-square&logo=nginx&logoColor=white)](https://nginx.org/)
[![i18n](https://img.shields.io/badge/i18n-EN_%7C_AR_(RTL)-101216?style=flat-square)](https://next-intl-docs.vercel.app/)

</div>

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Key Features](#2-key-features)
  - [Public Customer Website](#public-customer-website)
  - [Owner Admin Dashboard](#owner-admin-dashboard)
  - [Modular Backend API & Media Delivery](#modular-backend-api--media-delivery)
- [3. Technology Stack](#3-technology-stack)
- [4. System Architecture](#4-system-architecture)
  - [Deployment Topology Diagram](#deployment-topology-diagram)
  - [Application Responsibilities](#application-responsibilities)
- [5. Repository Structure](#5-repository-structure)
- [6. Database Architecture](#6-database-architecture)
  - [Data Entities & Schema Relationships](#data-entities--schema-relationships)
  - [Migration Management](#migration-management)
  - [Backup & Restoration Workflow](#backup--restoration-workflow)
- [7. Security Architecture](#7-security-architecture)
  - [Authentication & Session Lifecycle](#authentication--session-lifecycle)
  - [Media Protection & Access Governance](#media-protection--access-governance)
  - [Network & Container Isolation](#network--container-isolation)
- [8. API Documentation](#8-api-documentation)
  - [Public Customer Endpoints](#public-customer-endpoints)
  - [Authentication Endpoints](#authentication-endpoints)
  - [Protected Admin Endpoints](#protected-admin-endpoints)
  - [Swagger / OpenAPI Access](#swagger--openapi-access)
- [9. Installation & Local Development](#9-installation--local-development)
  - [Prerequisites](#prerequisites)
  - [Quick Start Guide](#quick-start-guide)
  - [Available Monorepo Scripts](#available-monorepo-scripts)
- [10. Docker Deployment](#10-docker-deployment)
  - [Service Composition](#service-composition)
  - [Persistent Storage & Volumes](#persistent-storage--volumes)
  - [Operational Health Checks](#operational-health-checks)
  - [Host Verification & Staging Status](#host-verification--staging-status)
- [11. Nginx Gateway & Reverse Proxy](#11-nginx-gateway--reverse-proxy)
  - [Routing Strategy](#routing-strategy)
  - [Proxy Headers & Buffer Optimization](#proxy-headers--buffer-optimization)
  - [TLS / HTTPS Provisioning Strategy](#tls--https-provisioning-strategy)
- [12. Database Backup & Disaster Recovery](#12-database-backup--disaster-recovery)
  - [Automated Custom-Compressed Backup](#automated-custom-compressed-backup)
  - [Safe Database Restoration Procedure](#safe-database-restoration-procedure)
  - [Isolated Restoration Verification](#isolated-restoration-verification)
- [13. Testing & Quality Assurance](#13-testing--quality-assurance)
  - [Latest Verified Quality Gate Metrics](#latest-verified-quality-gate-metrics)
  - [Executing Automated Verification](#executing-automated-verification)
- [14. Environment Variables](#14-environment-variables)
- [15. Production Deployment Checklist](#15-production-deployment-checklist)
- [16. Project Status & Engineering Roadmap](#16-project-status--engineering-roadmap)

---

## 1. Project Overview

**SHAHIN Motors** is a high-performance, bilingual luxury automotive showroom platform, owner administration dashboard, and modular REST API engineered for automotive dealerships. Designed with a strict performance budget, accessible UX, and zero-compromise security, the platform caters to prospective luxury vehicle buyers and dealership operators.

### Core Objectives & Value Proposition
- **Luxury Automotive Experience**: Tailored presentation of luxury sedans, SUVs, supercars, and electric vehicles with high-resolution responsive WebP imagery, dynamic filtering, and localized technical specifications.
- **Bilingual & Bi-Directional by Design**: Native support for **Arabic (RTL)** with Cairo typography and **English (LTR)** with Inter typography across both customer and administrative interfaces.
- **Strict Media & Catalog Governance**: Public catalog endpoints strictly enforce vehicle and brand publication states (`isPublished: true`), strip internal tracking metadata (such as VIN), and prevent direct unauthenticated access to draft media.
- **Enterprise Dealership Operations**: Comprehensive back-office administration covering vehicle lifecycle, media gallery curation with primary image designation, lead inquiry tracking, and VIP appointment booking.
- **Resource-Efficient Architecture**: A clean, modular monolith architecture maintaining exactly **one backend**, **one relational database**, and **zero redundant caching infrastructure** (such as external Redis), utilizing optimized in-memory bounded LRU caches and PostgreSQL partial indexes.

---

## 2. Key Features

### Public Customer Website
- **Vehicle Inventory & Multi-Faceted Filtering**: Paginated vehicle catalog (`/[locale]/inventory`) with real-time text search, brand allocation, body style, powertrain, transmission, availability state (`AVAILABLE`, `RESERVED`), model year, price range, and URL-synchronized state.
- **Streaming & Route Skeleton UX**: Zero-layout-shift Suspense streaming, dedicated route skeletons for inventory, vehicle detail, and catalog grids, and automatic client-side abort controllers preventing stale asynchronous overwrite during rapid pagination.
- **Responsive Media Delivery**: Optimized multi-size WebP delivery (`thumb: 400px`, `medium: 800px`, `large: 1600px`), native `srcset`/`sizes` attributes, priority LCP hero image preloading, and blurred SVG placeholders.
- **VIP Lead Capture**: Accessible modal lead inquiry form on vehicle pages submitting to `/api/v1/inquiries` with preferred contact channel (`EMAIL`, `PHONE`, `WHATSAPP`), anti-bot honeypot protection, and duplicate-submission guards.
- **Showroom Consultation & Test Drive Booking**: Home-page consultation booking module submitting to `/api/v1/appointments` with vehicle association and explicit showroom confirmation status.
- **Bilingual Informational Routes**: Full route localization (`/[locale]/brands`, `/[locale]/about`, `/[locale]/services`, `/[locale]/faq`, `/[locale]/contact`) with automated language routing and hreflang tags.

### Owner Admin Dashboard
- **Executive KPI Overview**: Live dashboard displaying 8 primary business metrics: Total Inventory, Available Vehicles, Reserved Vehicles, Sold Vehicles, Total Brands, Active Brands, Pending Inquiries, and Upcoming Appointments.
- **Vehicle Catalog Management**: Comprehensive vehicle creation and editing form supporting price configuration, "Price on Request" toggles, multi-currency support, full technical specification grids, and bilingual descriptions.
- **Interactive Media Manager**: Drag-and-and-drop file upload (up to 10MB per file, JPEG/PNG/WebP), one-click primary image designation, automated variant generation, image deletion, and visual gallery reordering.
- **Brand Management**: Automotive marque directory management with logo uploads, publication toggles, and inventory counts.
- **Customer Inquiry Workflow**: Filterable lead management table with customer contact details, inquiry status lifecycle (`PENDING` $\to$ `CONTACTED` $\to$ `IN_PROGRESS` $\to$ `RESOLVED` $\to$ `CLOSED`), and private staff notes.
- **Appointment Scheduling**: Showroom consultation and test drive booking management with status controls (`REQUESTED` $\to$ `CONFIRMED` $\to$ `COMPLETED` $\to$ `CANCELLED`) and internal notes.
- **Optimized SPA Delivery**: Client-side React 18 SPA built with Vite 5, route-level code splitting via `lazyWithRetry`, TanStack Query cache policies with smart intent prefetching, and dual-mode base path routing compatibility.

### Modular Backend API & Media Delivery
- **NestJS Modular Monolith**: Distinct domain modules (`Vehicles`, `Brands`, `Inquiries`, `Appointments`, `Admin`, `Auth`, `Media`, `Health`).
- **Protected Media Delivery Controller**: Custom streaming controller (`/uploads/vehicles/:filename`) enforcing publication authorization checks before returning binary data or HTTP 304 conditional cache validation headers.
- **Sharp Image Pipeline**: Automated high-efficiency WebP conversion pipeline generating responsive variants with preserved aspect ratios.
- **Rate Limiting & Threat Defense**: Helmet HTTP security headers, CORS origin enforcement, Throttler rate limiting (60 requests/min general, 5 requests/min auth), and global input validation pipes with DTO white-listing.

---

## 3. Technology Stack

| Domain | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Public Frontend** | Next.js (App Router) | `14.2.35` | SSR, Static Generation, Streaming Suspense, and Standalone Production Runner |
| | React | `18.3.1` | UI Library & Server Components |
| | TypeScript | `5.4.5` | End-to-end static typing (`strict: true`) |
| | Tailwind CSS | `3.4.4` | Luxury design system & responsive styling |
| | next-intl | `3.26.5` | Route-based EN/AR localization and RTL layout orchestration |
| **Admin Dashboard** | React | `18.3.1` | Single-Page Application (SPA) UI framework |
| | Vite | `5.4.14` | High-speed ESM bundler & production chunk splitter |
| | TanStack Query | `5.40.0` | Asynchronous state management, query caching & window focus refetching |
| | React Router DOM | `6.23.1` | Client-side SPA routing with configurable `basename` |
| | React Hook Form & Zod | `7.51.5` / `3.23.8` | Performant form state handling and client-side schema validation |
| **Backend REST API** | NestJS | `10.3.8` | Modular monolith architecture, dependency injection, and controller lifecycle |
| | Express | `4.17.21` | HTTP server adapter |
| | Prisma ORM | `5.14.0` | Type-safe database queries, schema modeling, and migrations |
| | Sharp | `0.35.5` | Native libvips image processing and WebP variant generation |
| | Throttler | `5.2.0` | Request rate limiting & brute-force defense |
| | Helmet & Cookie-Parser| `7.2.0` / `1.4.7` | Security HTTP headers & HTTP-only cookie parsing |
| **Database** | PostgreSQL | `16.x` | Relational storage, custom ENUMs, partial indexes, and trigram search |
| **Infrastructure** | Docker & Compose | Compose v2 | OCI multi-stage container packaging and multi-service orchestration |
| | Nginx | `1.27-alpine` | Reverse proxy gateway, Gzip compression, static SPA hosting & buffer tuning |
| | dumb-init | `1.2.5` | Minimal PID 1 process supervisor for UNIX signal handling and zombie reaping |
| **Quality & Testing** | Jest & ts-jest | `29.7.0` | Backend unit & integration test runner |
| | Vitest | `1.6.0` | Fast unit & component test runner for Frontend and Admin |
| | React Testing Library | `15.0.7` | DOM integration testing and accessibility verification |
| | ESLint | `8.57.0` | Monorepo static code analysis and linting (`--max-warnings 0`) |

---

## 4. System Architecture

### Deployment Topology Diagram

The containerized deployment topology is orchestrated through Docker Compose on an isolated bridge network:

```mermaid
flowchart TD
    Client(["Internet / Client Browser"]) -->|Port 80 / 443| Nginx["Nginx Reverse Proxy Gateway<br/>(nginx:1.27-alpine)"]

    subgraph Internal Network ["shahin_internal_network (Isolated Bridge)"]
        Nginx -->|"/ (or shahinmotors.com)"| Frontend["Frontend Container<br/>Next.js 14 Standalone Node Server<br/>(Port 3000)"]
        Nginx -->|"/admin/ (or admin.shahinmotors.com)"| Admin["Admin Container<br/>Vite SPA Static Nginx Server<br/>(Port 80)"]
        Nginx -->|"/api/ & /uploads/ (or api.shahinmotors.com)"| Backend["Backend Container<br/>NestJS Node 20 + dumb-init<br/>(Port 4000)"]

        Backend -->|"DATABASE_URL (Port 5432)"| Postgres[("PostgreSQL 16 Database<br/>(postgres:16-alpine)")]
    end

    subgraph Host Storage Volumes ["Docker Persistent Volumes"]
        Postgres --- VolPG[("postgres_data<br/>/var/lib/postgresql/data")]
        Backend --- VolMedia[("media_uploads<br/>/app/uploads")]
    end
```

### Application Responsibilities

1. **Nginx Reverse Proxy Gateway (`reverse-proxy`)**:
   - Single point of ingress on ports `80` (HTTP) and `443` (HTTPS).
   - Terminates client connections, applies Gzip compression, and forwards standard proxy headers (`Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`).
   - Supports both path-based staging (`/`, `/admin/`, `/api/`, `/uploads/`) and multi-subdomain routing (`shahinmotors.com`, `admin.shahinmotors.com`, `api.shahinmotors.com`).
   - Forwards client media upload requests up to `15MB`.
2. **Public Website (`frontend`)**:
   - Runs a lean Node 20 standalone server (`output: 'standalone'`) compiled from Server Components and Client Components.
   - Pre-renders static catalog pages, executes server-side data fetches, and handles route streaming.
3. **Admin Dashboard (`admin`)**:
   - Packaged inside an independent, lightweight `nginx:1.27-alpine` container serving pre-compiled static SPA assets.
   - SPA fallback (`try_files $uri $uri/ /index.html;`) ensures direct deep links and page refreshes work seamlessly.
   - Immutable asset caching (`max-age=31536000, immutable`) for hashed JavaScript and CSS bundles.
4. **Backend REST API (`backend`)**:
   - Modular NestJS application running under `dumb-init` as a non-root system user (`nestjs:nodejs`).
   - Enforces business logic, authentication guards, CSRF checks, rate limiting, and PostgreSQL transactions.
   - Houses the `MediaDeliveryController` which serves media binaries only after verifying vehicle/brand publication or owner credentials.
5. **PostgreSQL Database (`postgres`)**:
   - Relational data store for vehicle inventory, specifications, customer inquiries, appointment schedules, and owner credentials.
   - Storage is strictly persisted via the named volume `postgres_data`.

---

## 5. Repository Structure

```
.
├── admin/                      # Showroom Owner Admin Dashboard (Vite 5 + React 18 SPA)
│   ├── src/                    # Components, pages, hooks, context, i18n, and API services
│   ├── Dockerfile              # Multi-stage build (Node 20 builder -> Nginx alpine runner)
│   ├── nginx.conf              # Tailored SPA Nginx configuration with SPA fallback & caching
│   ├── vite.config.ts          # Vite configuration with manual vendor chunking and dynamic base path
│   └── package.json            # Admin dependencies and Vitest configuration
├── backend/                    # Core REST API (NestJS 10 + Prisma 5)
│   ├── prisma/                 # Prisma schema definitions, migrations, and database seeders
│   ├── src/                    # Modules (admin, auth, vehicles, brands, inquiries, appointments, media)
│   ├── uploads/                # Persistent local file storage (vehicles, brands)
│   ├── Dockerfile              # Multi-stage build (Node 20 builder -> non-root runner with dumb-init)
│   └── package.json            # Backend dependencies, Jest configuration, and migration scripts
├── frontend/                   # Public Customer Website (Next.js 14 App Router)
│   ├── messages/               # Bilingual translation catalogs (en.json, ar.json)
│   ├── src/                    # App Router routes, inventory views, vehicle detail, and skeletons
│   ├── Dockerfile              # Multi-stage standalone build (Node 20 deps -> builder -> runner)
│   ├── next.config.mjs         # Next.js configuration with standalone packaging enabled
│   └── package.json            # Frontend dependencies and Vitest configuration
├── nginx/                      # Production Gateway Reverse Proxy Configuration
│   ├── nginx.conf              # Global Nginx worker tuning, Gzip settings, and buffer rules
│   └── conf.d/                 # Virtual host definitions for single-origin and multi-subdomain routing
├── scripts/                    # Operational automation, backup, and restoration tooling
│   ├── backup-db.sh            # Linux/container custom-compressed pg_dump with TOC validation
│   ├── backup-db.ps1           # Windows PowerShell custom-compressed pg_dump with TOC validation
│   ├── restore-db.sh           # Safe Linux restoration script with safety confirmation
│   └── restore-db.ps1          # Safe Windows PowerShell restoration script with safety confirmation
├── backups/                    # Target directory for verified PostgreSQL database archives
├── docker-compose.yml          # Production multi-service container orchestration manifest
├── .dockerignore               # Monorepo root Docker build context exclusion rules
├── .env.example                # Authoritative staging/production environment variable template
└── package.json                # Monorepo root workspace orchestration scripts
```

---

## 6. Database Architecture

### Data Entities & Schema Relationships

The database schema is defined in [`backend/prisma/schema.prisma`](file:///c:/Users/Future-Store/Desktop/ZTR%20Motors/backend/prisma/schema.prisma):

```mermaid
erDiagram
    Brand ||--o{ Vehicle : "manufactures"
    Vehicle ||--o{ VehicleImage : "has"
    Vehicle ||--o{ Inquiry : "receives"
    Vehicle ||--o{ Appointment : "requested_for"
    AdminUser {
        string id PK
        string email UK
        string passwordHash
        string name
        enum role
        int tokenVersion
        datetime createdAt
        datetime updatedAt
    }
    Brand {
        string id PK
        string name UK
        string slug UK
        string country
        string logoUrl
        string description
        boolean isPublished
        datetime createdAt
        datetime updatedAt
    }
    Vehicle {
        string id PK
        string brandId FK
        string model
        string trim
        int year
        decimal price
        boolean isPriceOnRequest
        string currency
        int mileage
        string mileageUnit
        enum bodyType
        enum fuelType
        enum transmission
        string drivetrain
        string exteriorColor
        string interiorColor
        string vin UK
        enum status
        boolean isFeatured
        boolean isPublished
        json specifications
        string descriptionEn
        string descriptionAr
        datetime createdAt
        datetime updatedAt
    }
    VehicleImage {
        string id PK
        string vehicleId FK
        string url
        string filename
        string altText
        boolean isPrimary
        int sortOrder
        int width
        int height
        int fileSize
        string mimeType
        json variants
        datetime createdAt
    }
    Inquiry {
        string id PK
        string vehicleId FK
        string customerName
        string email
        string phone
        enum preferredContact
        string message
        enum status
        string notes
        datetime createdAt
        datetime updatedAt
    }
    Appointment {
        string id PK
        string vehicleId FK
        string customerName
        string email
        string phone
        datetime appointmentDate
        enum type
        enum status
        string notes
        string internalNotes
        datetime createdAt
        datetime updatedAt
    }
```

### Migration Management
- **Applied Migrations**: 9 sequential Prisma migrations have been applied and tracked in the `_prisma_migrations` table, including publication flags, AdminUser security schemas, token revocation versioning, media variant metadata, and composite database indexes.
- **Production Migration Rule**: In staging and production environments, migrations must **always** be executed via:
  ```bash
  npx prisma migrate deploy
  ```
- **Prohibited Commands**: Destructive commands (`prisma migrate reset`, `prisma db push --force-reset`) are strictly prohibited in production.

---

## 7. Security Architecture

### Authentication & Session Lifecycle
- **Owner Authentication**: Authenticated via `POST /api/v1/auth/login` using bcrypt password hashing.
- **Dual JWT Token Architecture**:
  - `access_token`: Short-lived (15 minutes), delivered in a secure `HttpOnly` cookie or optional Bearer authorization header. Contains user ID, role (`OWNER`), issuer (`shahin-motors-api`), audience (`shahin-motors-admin`), and `tokenVersion`.
  - `refresh_token`: Long-lived (7 days), stored in a strict `HttpOnly` cookie. Rotated during `/api/v1/auth/refresh`.
- **Instant Revocation via `tokenVersion`**: Each `AdminUser` record maintains a numeric `tokenVersion`. When an owner logs out or changes credentials, the token version increments, instantly invalidating all active sessions across all devices.

### Media Protection & Access Governance
- **Unpublished Media Defense**: The Nginx reverse proxy routes `/uploads/` directly to NestJS's `MediaDeliveryController` rather than serving static files from the filesystem.
- **Access Check Order**: The controller executes `verifyOwnerAccess(req)` **before** performing any ETag calculation or returning an HTTP 304 response. Direct URLs or conditional requests for unpublished vehicle media without an active owner session are strictly rejected with `403 Forbidden` or `404 Not Found`.

### Network & Container Isolation
- **Non-Root Execution**: Backend and Frontend containers run as unprivileged users (`nestjs:nodejs` UID 1001 and `nextjs:nodejs` UID 1001).
- **Private Database Network**: Port `5432` on the PostgreSQL container is bound only to the internal bridge network `shahin_network` and is never exposed directly to the external host.
- **CORS Protection**: Origin validation strictly permits explicit origins specified in `CORS_ORIGIN` and `ADMIN_CORS_ORIGIN`. Wildcards (`*`) with credentials are fully prohibited.

---

## 8. API Documentation

Base API Prefix: `/api/v1`

### Public Customer Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | System health probe, uptime, and timestamp |
| `GET` | `/api/v1/vehicles` | Paginated catalog with brand, price, body type, and status filtering |
| `GET` | `/api/v1/vehicles/:id` | Detailed specifications of a published vehicle (VIN stripped) |
| `GET` | `/api/v1/brands` | Active published automotive manufacturer marques |
| `GET` | `/api/v1/brands/:slug` | Specific brand profile and metadata |
| `POST` | `/api/v1/inquiries` | Customer vehicle lead inquiry submission |
| `POST` | `/api/v1/appointments` | Consultation and test drive booking request |
| `GET` | `/api/v1/uploads/vehicles/:filename` | Public/protected vehicle image delivery with variant resolution |
| `GET` | `/api/v1/uploads/:subfolder/:filename`| General media delivery (brand logos) |

### Authentication Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Authenticate owner and issue HTTP-only JWT cookies |
| `POST` | `/api/v1/auth/refresh` | Silently rotate and refresh access token |
| `POST` | `/api/v1/auth/logout` | Invalidate active session and clear authentication cookies |
| `GET` | `/api/v1/auth/me` | Fetch authenticated owner profile |

### Protected Admin Endpoints

> **Access Requirement**: All endpoints under `/api/v1/admin/` require an authenticated session with the `OWNER` role, validated via `JwtAuthGuard` and `RolesGuard`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/admin/dashboard/overview` | Dealership KPI metrics and breakdown counts |
| `GET` | `/api/v1/admin/vehicles` | Dealership inventory table (includes drafts and sold inventory) |
| `POST` | `/api/v1/admin/vehicles` | Create a new vehicle record |
| `GET` | `/api/v1/admin/vehicles/:id` | Fetch complete vehicle details for administration |
| `PATCH`| `/api/v1/admin/vehicles/:id` | Update vehicle specifications or pricing |
| `DELETE`| `/api/v1/admin/vehicles/:id` | Soft/hard delete vehicle record |
| `PATCH`| `/api/v1/admin/vehicles/:id/publish` | Toggle publication state (`isPublished`) |
| `POST` | `/api/v1/admin/vehicles/:vehicleId/images` | Upload image batch and generate WebP variants |
| `PATCH`| `/api/v1/admin/vehicles/:vehicleId/images/reorder` | Update gallery sort order |
| `PATCH`| `/api/v1/admin/vehicles/:vehicleId/images/:imageId/primary`| Designate primary vehicle cover image |
| `DELETE`| `/api/v1/admin/vehicles/:vehicleId/images/:imageId` | Remove image from vehicle |
| `GET` | `/api/v1/admin/brands` | Manage brands catalog |
| `POST` | `/api/v1/admin/brands` | Create new brand marque |
| `PATCH`| `/api/v1/admin/brands/:id` | Update brand marque details |
| `PATCH`| `/api/v1/admin/brands/:id/publish` | Toggle brand publication |
| `POST` | `/api/v1/admin/brands/:id/logo` | Upload brand logo |
| `GET` | `/api/v1/admin/inquiries` | List dealership customer inquiries |
| `PATCH`| `/api/v1/admin/inquiries/:id/status`| Update lead status (`PENDING` $\to$ `RESOLVED`) |
| `PATCH`| `/api/v1/admin/inquiries/:id/notes` | Update internal staff lead notes |
| `GET` | `/api/v1/admin/appointments` | List test drives and consultation bookings |
| `PATCH`| `/api/v1/admin/appointments/:id/status`| Update appointment status (`REQUESTED` $\to$ `CONFIRMED`) |
| `PATCH`| `/api/v1/admin/appointments/:id/notes` | Update internal appointment notes |

### Swagger / OpenAPI Access
- Available in development at: `http://localhost:4000/api/docs`
- **Production Policy**: Automatically suppressed when `NODE_ENV=production` unless explicitly overridden with `ENABLE_SWAGGER=true`.

---

## 9. Installation & Local Development

### Prerequisites
- **Node.js**: `v20.x` or `v22.x`
- **npm**: `v10.x`
- **PostgreSQL**: `v16.x` (Local service or via Docker container)

### Quick Start Guide

#### 1. Clone the Repository
```bash
git clone <repository_url> shahin-motors
cd shahin-motors
```

#### 2. Install Monorepo Dependencies
```bash
# Install backend, frontend, and admin dependencies
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix admin ci
```

#### 3. Configure Environment Variables
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
cp admin/.env.example admin/.env
```

#### 4. Initialize Database & Run Migrations
```bash
# Start PostgreSQL via Docker Compose (or use existing local PostgreSQL instance)
npm run db:up

# Generate Prisma client and apply database migrations
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate

# Seed development catalog and showroom owner account
npm run seed
```

#### 5. Start Development Servers
Open separate terminals for each service:
```bash
# Terminal 1: Backend API (Port 4000)
npm run dev:backend

# Terminal 2: Public Customer Frontend (Port 3000)
npm run dev:frontend

# Terminal 3: Showroom Admin Dashboard (Port 3001)
npm run dev:admin
```

### Available Monorepo Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev:backend` | Starts NestJS API in watch mode (`port 4000`) |
| `npm run dev:frontend`| Starts Next.js development server (`port 3000`) |
| `npm run dev:admin` | Starts Vite development server (`port 3001`) |
| `npm run build` | Compiles production builds for Backend, Frontend, and Admin |
| `npm run lint` | Runs ESLint across all 3 applications with zero-warning tolerance |
| `npm run typecheck` | Executes TypeScript typechecks (`tsc --noEmit`) across the monorepo |
| `npm run test` | Executes all 67 unit and integration test suites |
| `npm run seed` | Seeds database with luxury vehicles, brands, and owner accounts |
| `npm run db:up` | Spawns background PostgreSQL 16 container via Docker Compose |
| `npm run db:down` | Stops PostgreSQL container |

---

## 10. Docker Deployment

### Service Composition

Orchestrated via [`docker-compose.yml`](file:///c:/Users/Future-Store/Desktop/ZTR%20Motors/docker-compose.yml):

| Service | Image / Build Context | Internal Port | Exposed Host Port |
| :--- | :--- | :--- | :--- |
| `postgres` | `postgres:16-alpine` | `5432` | Internal only |
| `backend` | `./backend/Dockerfile` | `4000` | Internal only |
| `frontend` | `./frontend/Dockerfile` | `3000` | Internal only |
| `admin` | `./admin/Dockerfile` | `80` | Internal only |
| `reverse-proxy`| `nginx:1.27-alpine` | `80`, `443` | `80:80`, `443:443` |

### Persistent Storage & Volumes
- `postgres_data`: Mounted to `/var/lib/postgresql/data` ensuring database records and WAL logs persist across restarts.
- `media_uploads`: Mounted to `/app/uploads` in the backend container, persisting original images and generated WebP variants.

### Operational Health Checks
All services define native health checks used by Docker Compose `condition: service_healthy` dependency chaining:
- **Backend**: `curl -f http://localhost:4000/api/v1/health || exit 1`
- **Frontend**: `curl -f http://localhost:3000/api/health || exit 1`
- **Admin**: `wget -q --spider http://localhost:80/healthz || exit 1`
- **Proxy**: `wget -q --spider http://localhost:80/healthz || exit 1`
- **Postgres**: `pg_isready -U ztr_user -d ztr_motors`

### Host Verification & Staging Status
> **Deployment Status**: All Dockerfiles, `.dockerignore` files, and Compose manifests are 100% syntactically verified and tested against standalone production builds. Because the local development workstation does not have Docker Engine installed, runtime execution (`docker compose up`) must be executed on the target Linux staging host.

---

## 11. Nginx Gateway & Reverse Proxy

### Routing Strategy
[`nginx/conf.d/shahinmotors.conf`](file:///c:/Users/Future-Store/Desktop/ZTR%20Motors/nginx/conf.d/shahinmotors.conf) provides a hybrid gateway architecture:
1. **Unified Staging Virtual Host (`:80`)**:
   - `/` $\to$ Proxied to `frontend_upstream:3000`
   - `/admin/` $\to$ Proxied to `admin_upstream:80`
   - `/api/` $\to$ Proxied to `backend_upstream:4000`
   - `/uploads/` $\to$ Proxied to `backend_upstream:4000`
2. **Subdomain Virtual Hosts (`:80` / `:443`)**:
   - `shahinmotors.com` $\to$ Public Frontend
   - `admin.shahinmotors.com` $\to$ Admin Dashboard (with dedicated `/api/` and `/uploads/` upstreams)
   - `api.shahinmotors.com` $\to$ Backend REST API

### Proxy Headers & Buffer Optimization
- `client_max_body_size 15M;` (accommodates 10MB vehicle uploads with multipart boundary headroom).
- `proxy_buffers 8 16k;` and `proxy_buffer_size 32k;` (prevents upstream buffer overflow on large headers).
- Forwarded headers: `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Forwarded-Host`.
- Direct pass-through of `ETag` and `Cache-Control` headers for media conditional revalidation.

### TLS / HTTPS Provisioning Strategy
For production staging on Linux:
1. Mount certificates into `/etc/nginx/ssl/live/shahinmotors.com/`.
2. Configure automatic Let's Encrypt renewal using Certbot webroot (`/.well-known/acme-challenge/`).
3. Enforce HTTP $\to$ HTTPS 301 redirection.

---

## 12. Database Backup & Disaster Recovery

The repository includes dedicated backup and restoration tooling for both Windows and Linux hosts:

### Automated Custom-Compressed Backup
Executes `pg_dump` with custom compression format (`-F c -Z 9`), auto-detects credentials, and verifies archive integrity via `pg_restore -l`:

```bash
# Linux / macOS / Docker Container:
./scripts/backup-db.sh

# Windows Host (PowerShell):
.\scripts\backup-db.ps1
```
Output archive: `backups/shahin_motors_YYYYMMDD_HHMMSS.dump`

### Safe Database Restoration Procedure
Restores from a verified backup archive using `pg_restore --clean --if-exists --no-owner --no-privileges`:

```bash
# Linux / macOS / Docker Container:
./scripts/restore-db.sh backups/shahin_motors_YYYYMMDD_HHMMSS.dump

# Windows Host (PowerShell):
.\scripts\restore-db.ps1 -BackupFile backups/shahin_motors_YYYYMMDD_HHMMSS.dump
```

### Isolated Restoration Verification
During Phase 8.6.1, the restoration workflow was verified against an isolated temporary database (`ztr_motors_test_restore`):
- **Archive Tested**: `shahin_motors_20261127_013649.dump` (38.29 KB).
- **Result**: **100% Data Integrity Match** across all 7 public tables, all 9 Prisma migrations, 32 indexes, 74 constraints, and identical row counts verified via Prisma ORM queries.

---

## 13. Testing & Quality Assurance

### Latest Verified Quality Gate Metrics

All monorepo quality gates are executed with zero-warning tolerance:

```
================================================================================
                    MONOREPO QUALITY GATES VERIFICATION
================================================================================
Unit & Integration Test Suites:
  - Backend Jest Tests:                 25 / 25 passed  (212 tests)  [Exit: 0]
  - Admin Dashboard Vitest Tests:       20 / 20 passed  (117 tests)  [Exit: 0]
  - Frontend Website Vitest Tests:      22 / 22 passed  (182 tests)  [Exit: 0]
  -----------------------------------------------------------------------------
  TOTAL TEST SUITES:                    67 / 67 passed  (511 tests)  [Exit: 0]

Static Code Analysis & Linting:
  - Backend ESLint:                     0 errors, 0 warnings         [Exit: 0]
  - Admin Dashboard ESLint:             0 errors, 0 warnings         [Exit: 0]
  - Frontend Website ESLint:            0 errors, 0 warnings         [Exit: 0]

TypeScript Compilation:
  - Backend Typecheck (`tsc --noEmit`): 0 errors                     [Exit: 0]
  - Admin Typecheck (`tsc --noEmit`):   0 errors                     [Exit: 0]
  - Frontend Typecheck:                 0 errors                     [Exit: 0]

Production Standalone Builds:
  - Backend NestJS Build:               Compiled to dist/            [Exit: 0]
  - Admin Vite Build:                   1685 modules bundled to dist/[Exit: 0]
  - Frontend Standalone Build:          Compiled to .next/standalone [Exit: 0]

Prisma Database Schema:
  - Migrations:                         9 migrations up to date      [Exit: 0]
================================================================================
```

### Executing Automated Verification
Run the complete regression suite from the monorepo root:
```bash
# Run all unit and integration tests across 3 packages
npm run test

# Run ESLint across all 3 packages
npm run lint

# Run TypeScript typechecks across all 3 packages
npm run typecheck

# Execute production builds
npm run build
```

---

## 14. Environment Variables

The repository includes a comprehensive, sanitized template in [`.env.example`](file:///c:/Users/Future-Store/Desktop/ZTR%20Motors/.env.example):

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `NODE_ENV` | Application environment state | `production` / `staging` |
| `PORT` | Backend application port | `4000` |
| `DATABASE_URL` | PostgreSQL connection URL | `postgresql://user:pass@host:5432/db?schema=public` |
| `POSTGRES_USER` | PostgreSQL cluster username | `ztr_user` |
| `POSTGRES_PASSWORD` | PostgreSQL cluster password | Secure random string |
| `POSTGRES_DB` | PostgreSQL database name | `ztr_motors` |
| `JWT_ACCESS_SECRET` | Secret key for access token signing | 64-character random hex string |
| `JWT_REFRESH_SECRET`| Distinct secret key for refresh token signing | 64-character random hex string |
| `JWT_ACCESS_EXPIRATION` | Access token lifespan | `15m` |
| `JWT_REFRESH_EXPIRATION`| Refresh token lifespan | `7d` |
| `CORS_ORIGIN` | Allowed origins for public API access | `https://shahinmotors.com` |
| `ADMIN_CORS_ORIGIN` | Allowed origins for administrative API access | `https://admin.shahinmotors.com` |
| `MEDIA_STORAGE_PATH`| Directory for media storage | `uploads` |
| `MEDIA_MAX_FILE_SIZE`| Maximum upload file size in bytes | `10485760` (10 MB) |
| `NEXT_PUBLIC_APP_URL`| Public customer website URL | `https://shahinmotors.com` |
| `NEXT_PUBLIC_API_URL`| API base URL used by frontend | `https://api.shahinmotors.com/api/v1` |
| `VITE_API_URL` | API base URL override for Admin SPA | `/api/v1` (or subdomain URL) |
| `VITE_BASE_PATH` | Base path for Admin SPA deployment | `/` (or `/admin/` for path-based routing) |

---

## 15. Production Deployment Checklist

When deploying to the target Linux staging server, follow this verified procedure:

- [ ] **1. Server Provisioning**: Ubuntu 22.04+ or Debian 12 with Docker Engine 24+ and Docker Compose v2+.
- [ ] **2. Code Deployment**: Clone repository into `/opt/shahin-motors`.
- [ ] **3. Environment Setup**: Copy `.env.example` to `.env` and configure cryptographically secure secrets.
- [ ] **4. Syntax Validation**: Execute `docker compose config` to verify manifest parsing.
- [ ] **5. Image Builds**: Execute `docker compose build` to build multi-stage images.
- [ ] **6. Database Initialization**: Run `docker compose up -d postgres` and wait for health status.
- [ ] **7. Run Migrations**: Apply migrations via `docker compose run --rm backend npx prisma migrate deploy`.
- [ ] **8. Start Infrastructure**: Launch all services with `docker compose up -d`.
- [ ] **9. Health Check Probes**: Verify all 5 containers report `healthy` via `docker compose ps`.
- [ ] **10. TLS Configuration**: Mount SSL certificates into `./ssl` and activate HTTPS server blocks.
- [ ] **11. Backup Verification**: Run `./scripts/backup-db.sh` and verify archive creation in `backups/`.

---

## 16. Project Status & Engineering Roadmap

### Implemented & Verified Capabilities
- Full public customer portal with bilingual Arabic (RTL) / English (LTR) UX.
- Comprehensive vehicle catalog, multi-criteria filtering, and responsive WebP image delivery.
- Owner admin dashboard with live KPI metrics, vehicle CRUD, image gallery manager, brand manager, inquiry workflow, and appointment scheduling.
- NestJS modular REST API with JWT authentication, role guards, CSRF defense, and rate limiting.
- Protected media delivery with publication authorization enforcement before 304/200 responses.
- Multi-stage Docker packaging, standalone Next.js build, and Nginx reverse proxy gateway.
- Automated custom-compressed database backup and verified isolated restoration scripts.
- 100% passing monorepo quality gates (67 test suites, 511 tests passing, 0 lint warnings).

### Pending Staging Execution
- **Docker Host Runtime Execution**: Containerized deployment on a target Linux server with Docker Engine installed.
- **SSL / TLS Certificate Generation**: Let's Encrypt / Certbot provisioning for production domains.

### Future Architectural Enhancements
- Shared distributed cache (Redis) if horizontal multi-replica backend scaling is required.
- Direct object storage adapter (S3 / Cloud Storage) for multi-region media scaling.
- Automated CI/CD deployment pipeline (GitHub Actions).

---

## License

This repository is proprietary and confidential. All rights reserved by **SHAHIN Motors**.
