# ZTR Motors — Architectural Decision Log (ADR)

This document records the architectural and technology decisions made for ZTR Motors, along with the context, alternatives considered, and trade-offs.

---

## ADR-001: Separation of Applications (`frontend/` and `backend/`)

- **Status**: Accepted
- **Context**: The project requires building the public customer-facing website and its supporting REST backend, with clean boundaries and the ability to add an admin application in a future phase without redesigning the backend.
- **Decision**: Establish two independent, decoupled top-level directories:
  - `frontend/`: Next.js application responsible for customer experience, SSR/SSG, localization, and styling.
  - `backend/`: NestJS application responsible for domain logic, database access, validation, and REST API endpoints.
- **Consequences**:
  - Positive: Clean separation of concerns; backend can serve future admin applications or mobile apps without refactoring.
  - Positive: Independent scaling, deployment, and testing pipelines.
  - Consideration: Requires configuring CORS and managing two development processes.

---

## ADR-002: Monorepo Package Management & Workspace Strategy

- **Status**: Accepted
- **Context**: We need a package management strategy that works across Windows, macOS, and Linux without fragile symlinks or phantom dependency issues between Next.js (React 18/19) and NestJS (Node.js runtime).
- **Decision**: Use independent `package.json` configurations in `frontend/` and `backend/`, orchestrated by a top-level root `package.json` that delegates scripts via `npm --prefix`.
- **Alternatives Considered**:
  - *pnpm workspaces*: Highly efficient, but requires global pnpm installation (not present out-of-the-box in this environment) and can introduce complex symlink resolution on Windows without developer mode enabled.
  - *Single shared package.json*: Causes dependency collisions between Next.js React ecosystem and NestJS server ecosystem.
- **Consequences**:
  - Dependencies are strictly isolated, preventing version pollution.
  - Root scripts provide a unified developer experience (`npm run dev:frontend`, `npm run build`, `npm run lint`).

---

## ADR-003: NestJS Modular Monolith over Microservices

- **Status**: Accepted
- **Context**: We need a backend architecture that cleanly separates vehicle discovery, vehicle details, brands, customer inquiries, and appointments without unnecessary infrastructure complexity.
- **Decision**: Implement a Modular Monolith in NestJS using domain modules (`HealthModule`, `VehiclesModule`, `BrandsModule`, `InquiriesModule`, `AppointmentsModule`).
- **Alternatives Considered**:
  - *Microservices*: Rejected as premature optimization that introduces network latency, distributed transactions, and high operational overhead for Phase 1.
- **Consequences**:
  - In-process module boundaries maintain encapsulation while keeping deployment simple.
  - Easy to extract individual modules into microservices in the future if inventory or inquiry loads demand it.

---

## ADR-004: Internationalization with `next-intl` (English & Arabic with RTL/LTR)

- **Status**: Accepted
- **Context**: The luxury customer website requires Arabic and English localization with authentic RTL (Right-to-Left) and LTR (Left-to-Right) layouts, responsive design, and luxury automotive typography.
- **Decision**: Adopt `next-intl` with localized route segments `/[locale]/...` and JSON message catalogs (`messages/en.json`, `messages/ar.json`).
- **Consequences**:
  - Full server-side and client-side translation support compatible with React Server Components.
  - The root layout injects `dir="rtl"` and `lang="ar"` dynamically for Arabic, enabling Tailwind CSS `rtl:` modifiers and logical layout properties.

---

## ADR-005: Database Persistence via Prisma ORM & PostgreSQL

- **Status**: Accepted
- **Context**: Need a type-safe, declarative data persistence layer with easy migrations and strong PostgreSQL support.
- **Decision**: Select Prisma ORM 5.x/6.x with PostgreSQL 16.
- **Consequences**:
  - Type-safe database queries automatically generated from `schema.prisma`.
  - Schema serves as single source of truth for database models (`Brand`, `Vehicle`, `VehicleImage`, `Inquiry`, `Appointment`).
  - Graceful connection handling implemented in NestJS `PrismaService`.

---

## ADR-006: Testing Strategy (Vitest for Frontend, Jest for Backend, Playwright for E2E)

- **Status**: Accepted
- **Context**: Different layers require optimal test runners without configuration conflict.
- **Decision**:
  - Backend: Jest (standard NestJS test runner) for unit and Supertest integration tests.
  - Frontend: Vitest for fast component/unit testing with React Testing Library.
  - E2E: Playwright for automated browser journey validation.
- **Consequences**:
  - Ultra-fast unit testing on the frontend without slow Babel/Jest transforms.
  - Native TypeScript execution on the backend with Jest and `ts-jest`.
