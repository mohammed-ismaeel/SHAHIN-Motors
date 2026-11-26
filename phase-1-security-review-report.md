# ZTR Motors — Phase 1 Security Review & Verification Report

**Review Date:** November 25, 2026  
**Auditor / Reviewer:** Senior Software Architect & Security Engineer  
**Status:** **READY FOR PHASE 2**  
**Monorepo Target:** ZTR Motors (NestJS Backend & Next.js Public Website)

---

## 1. Verified Implementation Details

An independent audit was conducted on the Phase 1 backend implementation files:
- **`AuthService`** (backend/src/modules/auth/auth.service.ts):
  - Hashing: Uses `bcryptjs` with 12 salt rounds (via `seed-owner.ts`). Verification uses constant-time string comparison (`bcrypt.compare`).
  - Access Token: Short-lived JWT (`15m` expiry) signed with `JWT_ACCESS_SECRET`. Contains claims: `sub`, `email`, `role`, and `tokenVersion`.
  - Refresh Token: Long-lived JWT (`7d` expiry) signed with dedicated `JWT_REFRESH_SECRET`.
  - Token Invalidation: `invalidateSessions(userId)` increments `AdminUser.tokenVersion` in PostgreSQL, instantly invalidating all active refresh tokens for that account.
- **`AuthController`** (backend/src/modules/auth/auth.controller.ts):
  - `@Throttle({ default: { limit: 5, ttl: 60000 } })`: Enforces brute-force rate limiting on login (max 5 attempts per minute).
  - Cookies:
    - `access_token`: `httpOnly: true`, `path: '/'`, `maxAge: 15m`, `secure: true` in production, `sameSite: 'strict'` (prod) / `'lax'` (dev).
    - `refresh_token`: `httpOnly: true`, `path: '/api/v1/auth'`, `maxAge: 7d`, `secure: true` in production, `sameSite: 'strict'` (prod) / `'lax'` (dev).
    - Path restriction on `refresh_token` ensures it is only transmitted on auth-specific routes (`/api/v1/auth/refresh`), never on general API calls.
  - `POST /api/v1/auth/logout`: Clears both cookies and increments `tokenVersion` on the server if an authenticated session exists.
- **`JwtAuthGuard`** (backend/src/modules/auth/guards/jwt-auth.guard.ts):
  - Cookie-first token extraction (`request.cookies['access_token']`), with fallback to `Authorization: Bearer <token>` for API clients.
  - Verifies token signature and attaches typed identity `AuthenticatedUser` (`id`, `email`, `role`) to the request.
- **`OwnerGuard`** (backend/src/modules/auth/guards/owner.guard.ts):
  - Enforces `user.role === 'OWNER'`. Rejects all others with `403 Forbidden`.
- **`seed-owner.ts`** (backend/prisma/seed-owner.ts):
  - Provisioning script reads `OWNER_EMAIL` and `OWNER_PASSWORD` from environment variables.
  - If password is omitted, generates a cryptographically strong 128-bit random password.
  - Hashes with 12 salt rounds using `bcryptjs`.
  - Upserts `AdminUser` record safely.

---

## 2. Security Issues Found During Review

During this audit, 5 critical and high-priority security/robustness issues were identified in the initial Phase 1 codebase:

| ID | Issue Description | Severity | Impact |
| :--- | :--- | :---: | :--- |
| **SEC-01** | **Pending Database Migrations on Live PostgreSQL**: Migration `20261124233000_add_admin_user_and_brand_publication` was generated in code but had not been executed against the running database (`AdminUser` table did not exist in DB). | **Critical** | Runtime failure on login/auth queries. |
| **SEC-02** | **Refresh Token Replay Vulnerability**: Stateless refresh tokens were previously re-issuable without server-side revocation tracking. A compromised refresh token could have been replayed repeatedly within its 7-day window. | **High** | Token theft allowed persistent unauthorized access even after legitimate refresh or logout. |
| **SEC-03** | **Permissive Wildcard CORS with Credentials**: In `backend/src/main.ts`, the CORS configuration permitted `*` when `allowedOrigins.includes('*')`, which is insecure and invalid when combined with `credentials: true`. | **High** | Risk of cross-origin credentialed access and browser CORS errors. |
| **SEC-04** | **Unpublished Brand Vehicle Leakage**: `VehiclesService.findAll` and `VehiclesService.findOne` filtered `vehicle.isPublished: true`, but did not check `vehicle.brand.isPublished: true`. | **Medium** | Vehicles belonging to unpublished/draft brands were accessible via search or direct ID lookup. |
| **SEC-05** | **Draft Vehicle Count Leakage**: `BrandsService.findAll` returned `_count: { vehicles: true }`, counting draft/unpublished vehicles in the public brand catalog. | **Low** | Leaked internal inventory numbers of unpublished vehicles to public visitors. |

---

## 3. Fixes Applied

All identified security issues were immediately remediated and verified:

1. **Applied Database Migrations & Verified Live DB (Fix for SEC-01)**:
   - Executed `prisma migrate deploy` against the live PostgreSQL database (`localhost:5432`).
   - Verified `AdminUser` table creation, `Brand.isPublished` column creation, and preservation of all 11 existing brands and 17 existing vehicles.
2. **Implemented Token Versioning & Replay Prevention (Fix for SEC-02)**:
   - Added `tokenVersion Int @default(1)` to `AdminUser` in `backend/prisma/schema.prisma`.
   - Deployed migration `20261125000000_add_token_version_to_admin_user`.
   - Included `tokenVersion` in JWT claims.
   - In `AuthService.refresh`, enforced `payload.tokenVersion === user.tokenVersion`. On each refresh, `tokenVersion` is incremented, immediately revoking any previous token in that chain and rejecting replay attempts.
   - In `AuthService.invalidateSessions` (called on `logout`), `tokenVersion` is incremented to invalidate active sessions on the server.
3. **Hardened CORS Against Wildcards (Fix for SEC-03)**:
   - Filtered out `*` from `allowedOrigins` in `backend/src/main.ts`.
   - Strict origin validation callback: only explicitly allowed origins (`http://localhost:3000`, `http://localhost:3001` or configured `CORS_ORIGIN`) are accepted with `credentials: true`.
4. **Enforced Brand Publication in Vehicle Catalog (Fix for SEC-04)**:
   - Updated `VehiclesService.findAll` to enforce `where.brand = { isPublished: true }`.
   - Updated `VehiclesService.findOne` to enforce `brand: { isPublished: true }`.
5. **Filtered Vehicle Counts on Public Brands (Fix for SEC-05)**:
   - Updated `BrandsService.findAll` to filter `_count.vehicles` by `where: { isPublished: true, status: { in: ['AVAILABLE', 'RESERVED'] } }`.

---

## 4. Migration & PostgreSQL Status

- **PostgreSQL Service**: `postgresql-x64-16` active and verified.
- **Database Name**: `ztr_motors` (Schema: `public`).
- **Migration History**:
  1. `20241124000000_init` (Applied)
  2. `20241124120000_update_schema` (Applied)
  3. `20261124233000_add_admin_user_and_brand_publication` (**Applied & Verified**)
  4. `20261125000000_add_token_version_to_admin_user` (**Applied & Verified**)
- **Data Integrity Verification**:
  - `Brand` count: **11** (100% preserved, `isPublished = true`).
  - `Vehicle` count: **17** (100% preserved).
  - `AdminUser` count: **1** (Provisioned via `seed:owner` with ID `42c5a630-0812-4d5c-8422-1f9ddfe0348f`).

---

## 5. Authentication Test Results

- **Unit Tests (`auth.service.spec.ts`, `auth.controller.spec.ts`, `auth-guards.spec.ts`)**:
  - Valid credentials verification: **Passed**
  - Invalid password rejection: **Passed** (`401 Unauthorized`)
  - Non-existent email rejection: **Passed** (`401 Unauthorized`)
  - Email case & whitespace normalization: **Passed**
  - Token pair generation (15m access / 7d refresh): **Passed**
  - Refresh token rotation: **Passed**
  - **Token replay detection with revoked tokenVersion**: **Passed** (`401 Unauthorized`)
  - Session invalidation on logout: **Passed**
  - Missing token rejection in `JwtAuthGuard`: **Passed** (`401 Unauthorized`)
  - Owner role enforcement in `OwnerGuard`: **Passed** (Rejects non-owners with `403 Forbidden`)

---

## 6. CSRF & CORS Verification

| Mechanism | Configuration | Verified Behavior |
| :--- | :--- | :--- |
| **Cookie Flags** | `httpOnly: true`, `secure: isProd`, `sameSite: strict/lax` | `httpOnly` prevents JavaScript access via XSS; `sameSite` prevents cross-site request forgery on browser navigation/submission. |
| **Cookie Paths** | `access_token` on `/`, `refresh_token` on `/api/v1/auth` | Sensitive 7-day refresh token cookie is only transmitted during refresh requests, minimizing attack surface. |
| **CORS Origins** | Strict array matching (`http://localhost:3000`, `http://localhost:3001`) | Requests from unauthorized origins are terminated with `CORS policy` error; wildcards (`*`) are disallowed with credentials. |
| **State-Changing Endpoints** | REST JSON endpoints + JWT guards | Cross-origin `<form>` submissions cannot inject JSON payloads or bypass CORS preflights (`OPTIONS`). |

---

## 7. Public API Security Results

- **Unpublished Vehicles**: Excluded from `findAll` and rejected with `404 Not Found` in `findOne`.
- **Unpublished Brands**: Excluded from `findAll` and rejected with `404 Not Found` in `findBySlug`.
- **Vehicles of Unpublished Brands**: Excluded from inventory search and rejected with `404 Not Found` in vehicle detail.
- **VIN Sanitization**: `formatPublicVehicle` removes `vin` from all public vehicle objects; `BrandsService.findBySlug` explicitly strips `vin` from nested vehicle arrays.
- **Spam / Bot Honeypot**: Inquiries and Appointments services drop bot submissions containing honeypot data silently without throwing unhandled exceptions.

---

## 8. Actual Build and Test Results

### Test Results:
- **Backend Unit Tests**: **50 / 50 passed** (9 test suites)
- **Backend E2E Tests**: **6 / 6 passed** (1 test suite)
- **Frontend Tests**: **155 / 155 passed** (17 test files)
- **Total Automated Tests**: **211 / 211 passed** (0 failures, 0 regressions)

### Code Quality & Build Results:
- **TypeScript Typecheck**:
  - `frontend`: `tsc --noEmit` — **0 errors**
  - `backend`: `tsc --noEmit` — **0 errors**
- **ESLint**:
  - `frontend`: `next lint` — **0 warnings, 0 errors**
  - `backend`: `eslint "{src,apps,libs,test}/**/*.ts" --max-warnings 0` — **0 warnings, 0 errors**
- **Production Builds**:
  - `backend`: `nest build` — **Success (exit code 0)**
  - `frontend`: `next build` (Next.js 14 SSG/SSR) — **Success (exit code 0, 17/17 pages generated)**

---

## 9. Remaining Blockers

**None.**  
There are zero blockers, zero failing tests, zero unapplied migrations, and zero unresolved security issues for Phase 1.

---

## 10. Final Recommendation

### **RECOMMENDATION: READY FOR PHASE 2**

The backend security foundation is robust, thoroughly tested, and ready to serve the upcoming **Phase 2: Admin Dashboard Application Setup & Authentication UI** (`admin/` Vite + React 18 + TypeScript).
