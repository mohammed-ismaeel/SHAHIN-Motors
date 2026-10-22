# ZTR Motors — Development Setup & Environment Guide

This document describes how to configure, run, and verify the ZTR Motors development environment on Windows, macOS, or Linux.

## 1. Prerequisites

Verify your workstation has the following installed:

| Tool | Required Version | Status in Current Environment |
|---|---|---|
| Node.js | `>= 20.x` (LTS) | Installed (`v22.18.0`) |
| npm | `>= 10.x` | Installed (`10.8.2`) |
| Docker & Docker Compose | Optional (PostgreSQL 16) | Docker Desktop installed (`29.8.2`) |
| Git | `>= 2.40` | Installed (`2.46.0`) |

> [!NOTE]
> Verified on this workstation (2026-10-22):
> - Docker CLI is installed, but the Docker Desktop daemon was **not running** (`docker info` could not reach the engine).
> - A native Windows service `postgresql-x64-16` is **running and listening on port 5432**.
> - `npx prisma migrate status` reached that server but failed with `P1000` (authentication failed for `ztr_user`). The template credentials do not exist on the native server yet.
>
> Pick ONE option below. If you choose Docker, the native service already occupies port 5432 — either stop it or set `POSTGRES_PORT` (e.g. `5433`) and update `DATABASE_URL` accordingly.

---

## 2. Environment Configuration

The monorepo uses `.env.example` templates to ensure zero real credentials are leaked into source control.

### Step 2.1: Backend Environment
Copy the example file to `backend/.env`:
```powershell
Copy-Item .env.example backend\.env
```
Ensure `backend/.env` contains:
```env
PORT=4000
NODE_ENV=development
API_PREFIX=/api/v1
CORS_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://ztr_user:ztr_secret_password@localhost:5432/ztr_motors?schema=public
```

### Step 2.2: Frontend Environment
Copy the example file to `frontend/.env.local`:
```powershell
Copy-Item .env.example frontend\.env.local
```
Ensure `frontend/.env.local` contains:
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_DEFAULT_LOCALE=en
```

---

## 3. Database Setup (PostgreSQL 16)

### Option A: Using Docker Compose (Recommended)
1. Ensure Docker Desktop is active (unpaused).
2. Start the database container:
   ```bash
   npm run db:up
   ```
3. Check database container status:
   ```bash
   npm run db:status
   ```
4. Stop the database container:
   ```bash
   npm run db:down
   ```

### Option B: Local PostgreSQL Service (Manual)
If you prefer running a native PostgreSQL service:
1. Create a database named `ztr_motors`.
2. Create a user `ztr_user` with password `ztr_secret_password` (or adjust `backend/.env` to match your local credentials).
3. Grant permissions:
   ```sql
   CREATE DATABASE ztr_motors;
   CREATE USER ztr_user WITH ENCRYPTED PASSWORD 'ztr_secret_password';
   GRANT ALL PRIVILEGES ON DATABASE ztr_motors TO ztr_user;
   ```

### Step 3.1: Generate Prisma Client & Run Migrations
Once PostgreSQL is running:
```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
```

---

## 4. Installing Dependencies

Install dependencies for both projects:
```powershell
# From root directory:
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

---

## 5. Running the Development Servers

Run the backend and frontend in separate terminal windows:

### Terminal 1: Backend API
```powershell
npm run dev:backend
```
- REST API: `http://localhost:4000/api/v1`
- Swagger Documentation: `http://localhost:4000/api/docs`
- Health Probe: `http://localhost:4000/api/v1/health`

### Terminal 2: Customer Website
```powershell
npm run dev:frontend
```
- English Portal: `http://localhost:3000/en`
- Arabic Portal: `http://localhost:3000/ar`

---

## 6. Monorepo Quality Commands

Execute quality checks across both applications from the root directory:

```bash
# Typecheck both frontend and backend
npm run typecheck

# Lint both frontend and backend
npm run lint

# Run unit tests
npm run test

# Build production bundles
npm run build
```

---

## 7. Troubleshooting: Prisma engine download fails (`ECONNRESET`)

On this workstation, `@prisma/engines` postinstall (and `npx prisma -v`) failed with `Error: aborted ... code: 'ECONNRESET'` while Node.js downloaded engine binaries from `binaries.prisma.sh`. `curl` downloaded the same files successfully, so the issue is specific to Node's TLS stream on this network.

Workaround applied (Prisma 5.22.0, engine commit `605197351a3c8bdd595af2d2a9bc3025bca48ea2`):

```powershell
cd backend
npm install --ignore-scripts
$base = "https://binaries.prisma.sh/all_commits/605197351a3c8bdd595af2d2a9bc3025bca48ea2/windows"
curl.exe -L -o schema-engine.exe.gz "$base/schema-engine.exe.gz"
curl.exe -L -o query_engine.dll.node.gz "$base/query_engine.dll.node.gz"
# Decompress into node_modules/@prisma/engines as:
#   schema-engine-windows.exe
#   query_engine-windows.dll.node
npx prisma -v        # should list both engines from node_modules\@prisma\engines
npx prisma generate
```

> [!IMPORTANT]
> These binaries live inside `node_modules` and are lost on a clean reinstall. If the Prisma version changes, the engine commit hash changes too — read it from `node_modules/@prisma/engines/package.json` (`@prisma/engines-version`).
