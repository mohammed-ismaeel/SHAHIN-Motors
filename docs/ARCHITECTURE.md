# ZTR Motors — Architecture Blueprint

## 1. System Overview

ZTR Motors is a high-performance, premium automotive commerce platform engineered for an exquisite digital customer experience and robust back-office extensibility.

Phase 1 establishes the foundational engineering layer consisting of:
1. **Public Customer Frontend (`frontend/`)**: A Next.js App Router application delivering a localized (English / Arabic), responsive, accessible luxury automotive showcase.
2. **Modular Monolith Backend (`backend/`)**: A NestJS REST API backed by PostgreSQL and Prisma ORM, providing domain-driven services for vehicle inventory, brand showcases, customer inquiries, and appointment booking.

```mermaid
graph TD
    subgraph Client Layer
        WebUser[Public Customer / Browser]
        NextApp[Next.js App Router Frontend]
    end

    subgraph API Layer
        NestAPI[NestJS REST API Modular Monolith]
        Swagger[OpenAPI / Swagger Documentation]
    end

    subgraph Domain Modules
        HealthMod[HealthModule]
        VehiclesMod[VehiclesModule]
        BrandsMod[BrandsModule]
        InquiriesMod[InquiriesModule]
        AppointmentsMod[AppointmentsModule]
    end

    subgraph Data Layer
        Prisma[Prisma ORM Client]
        Postgres[(PostgreSQL 16 Database)]
    end

    WebUser -->|HTTPS / LTR & RTL| NextApp
    NextApp -->|REST API Requests / JSON| NestAPI
    NestAPI --> Swagger
    NestAPI --> HealthMod
    NestAPI --> VehiclesMod
    NestAPI --> BrandsMod
    NestAPI --> InquiriesMod
    NestAPI --> AppointmentsMod
    VehiclesMod --> Prisma
    BrandsMod --> Prisma
    InquiriesMod --> Prisma
    AppointmentsMod --> Prisma
    Prisma --> Postgres
```

## 2. Boundaries and Scope Discipline

- **Public-Facing Only**: Phase 1 includes exclusively the public customer web interface and its supporting customer API.
- **No Admin Application in Scope**: There is deliberately no `apps/admin`, administrative dashboard, or back-office web app in this phase.
- **Future-Proof Extensibility**:
  - The backend domain modules encapsulate business rules and database entities cleanly.
  - Future administrative endpoints (e.g. inventory ingestion, lead CRM management, appointment confirmation) can be exposed either via scoped controllers within the existing domain modules or via role-guarded routes without restructuring the domain logic.
  - Authentication (JWT / OAuth2 / RBAC) is architected to slot into the NestJS middleware/guard pipeline without impacting customer endpoints.

## 3. Frontend Architecture (`frontend/`)

### 3.1 Technology Stack
- **Next.js 14+ (App Router)**: Utilizing React Server Components (RSC) for initial page render speed and client components for interactive luxury elements.
- **TypeScript**: Strict mode enabled (`strict: true`, no implicit any).
- **Tailwind CSS**: Custom automotive design system with luxury tokens:
  - Deep obsidian (`#0B0D11`) and carbon tones (`#14171F`, `#1E232E`)
  - Warm champagne gold / metallic amber accents (`#D4AF37`)
  - Premium typography: Modern geometric sans for English (Inter), legible calligraphic sans for Arabic (Cairo / Tajawal).
- **Internationalization (`next-intl`)**:
  - Route-based locale detection: `/[locale]/...` (`en` and `ar`).
  - Automatic bidirectional handling: `dir="ltr"` for English, `dir="rtl"` for Arabic.
- **shadcn/ui Design Pattern**: Unstyled accessible primitives (Radix UI conventions) styled with Tailwind CSS, ensuring no vendor lock-in.
- **Validation**: Zod for client-side form validation and shared type definitions.

### 3.2 Directory Layout
```
frontend/
├── messages/               # Internationalization message bundles
│   ├── en.json             # English translations
│   └── ar.json             # Arabic translations
├── src/
│   ├── app/                # Next.js App Router
│   │   ├── [locale]/       # Localized route segment
│   │   │   ├── layout.tsx  # Root layout with HTML dir/lang attributes
│   │   │   ├── page.tsx    # Customer portal entry page
│   │   │   └── error.tsx   # Localized error boundary
│   │   └── api/            # Optional frontend edge handlers / proxies
│   ├── components/         # Component library
│   │   ├── ui/             # Core UI primitives (Button, Card, Input, Badge)
│   │   └── common/         # Layout components (Header, Footer, LanguageSwitcher)
│   ├── i18n/               # next-intl configuration and routing
│   │   ├── routing.ts      # Supported locales and pathnames
│   │   └── request.ts      # Server-side request translation loader
│   ├── lib/                # Shared utilities
│   │   ├── utils.ts        # Classname merging and formatting
│   │   └── env.ts          # Zod-validated environment config
│   └── types/              # Domain TypeScript types
├── public/                 # Static assets
└── tests/                  # Unit and integration test suites
```

## 4. Backend Architecture (`backend/`)

### 4.1 Modular Monolith
The backend is structured as a single deployable application partitioned into cohesive domain modules:

- **`HealthModule`**: Exposes `/api/v1/health` for uptime checks and database connectivity verification.
- **`VehiclesModule`**: Exposes `/api/v1/vehicles` for vehicle discovery, filtering (brand, year, price, body type), search, and vehicle details.
- **`BrandsModule`**: Exposes `/api/v1/brands` for retrieving automotive manufacturer catalogs and models.
- **`InquiriesModule`**: Exposes `/api/v1/inquiries` for customer inquiry submissions regarding specific inventory or general inquiries.
- **`AppointmentsModule`**: Exposes `/api/v1/appointments` for booking test drives, showroom appointments, and trade-in consultations.

### 4.2 Cross-Cutting Concerns
- **API Documentation**: Automated OpenAPI (Swagger) generation at `/api/docs`.
- **Validation & Serialization**: Global `ValidationPipe` with whitelist enforcement, payload transformation, and explicit DTO validation.
- **Error Handling**: Standardized `HttpExceptionFilter` ensuring uniform JSON error responses across all endpoints.
- **Logging**: Request/response execution time interceptor.
- **CORS**: Configurable origin matching for trusted frontend domains.

### 4.3 Data Model Blueprint (Prisma)
- **`Brand`**: Automotive manufacturers (e.g. Porsche, Ferrari, Mercedes-Benz, BMW).
- **`Vehicle`**: Vehicle inventory records with status (`AVAILABLE`, `RESERVED`, `SOLD`), pricing, specs (JSON), mileage, and multilingual descriptions.
- **`VehicleImage`**: High-resolution gallery images with ordering and hero flag.
- **`Inquiry`**: Customer lead capture linked optionally to a vehicle.
- **`Appointment`**: Test drive and consultation bookings with preferred time slots and status tracking.
