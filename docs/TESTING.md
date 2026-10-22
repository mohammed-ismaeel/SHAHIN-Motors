# ZTR Motors — Testing Strategy and Verification Guide

This document defines the testing architecture, frameworks, conventions, and execution procedures for ZTR Motors.

## 1. Testing Philosophy

The ZTR Motors testing strategy uses the Testing Pyramid to achieve high confidence with fast feedback cycles:

```
          / \
         /   \       E2E Tests (Playwright)
        / E2E \      Critical user journeys: navigation, language switch, inquiry submission
       /-------\
      / Integr. \    Backend API Integration Tests (Supertest)
     /           \   Controller + Service + DTO validation pipelines
    /-------------\
   /  Unit Tests   \ Frontend Component & Backend Service Tests (Vitest + Jest)
  /_________________\ Business logic, data formatting, domain models
```

---

## 2. Backend Testing (`backend/`)

### 2.1 Unit Tests
- **Framework**: Jest with `ts-jest`
- **Location**: Co-located with code using the `*.spec.ts` naming convention.
- **Coverage Focus**:
  - Service business logic (filtering algorithms, calculation logic, inquiry processing).
  - Custom pipes and validation rules.
  - Exception filters and interceptors.
- **Execution Command**:
  ```bash
  cd backend && npm run test
  # Or from root:
  npm run test:backend
  ```

### 2.2 Integration & API Tests (E2E)
- **Framework**: Jest with Supertest
- **Location**: `backend/test/` directory (`*.e2e-spec.ts`).
- **Coverage Focus**:
  - Full HTTP request lifecycle from controller to mock persistence layer.
  - Status codes, response schemas, and error shapes.
  - Swagger OpenAPI spec validity.
- **Execution Command**:
  ```bash
  cd backend && npm run test:e2e
  # Or from root:
  npm run test:e2e:backend
  ```

---

## 3. Frontend Testing (`frontend/`)

### 3.1 Unit & Component Tests
- **Framework**: Vitest + React Testing Library + `@testing-library/jest-dom`
- **Location**: `frontend/src/**/*.test.tsx` or `frontend/tests/`
- **Coverage Focus**:
  - UI component rendering and interaction states.
  - RTL/LTR layout behavior and Arabic/English text direction.
  - Form validation rules (Zod schemas).
  - Language switcher and accessibility attributes (ARIA roles, keyboard navigation).
- **Execution Command**:
  ```bash
  cd frontend && npm run test
  # Or from root:
  npm run test:frontend
  ```

### 3.2 End-to-End Tests
- **Framework**: Playwright
- **Location**: `frontend/e2e/`
- **Coverage Focus**:
  - Complete customer journeys:
    - Visiting `/en` and `/ar` and verifying correct `dir` attribute on `<html>`.
    - Navigating vehicle catalogs and filter interactions.
    - Submitting test drive booking inquiries.
- **Execution Command**:
  ```bash
  cd frontend && npm run test:e2e
  # Or from root:
  npm run test:e2e:frontend
  ```

---

## 4. Continuous Verification Matrix

| Check | Tool | Command | Pass Criteria |
|---|---|---|---|
| Frontend Lint | ESLint | `npm run lint:frontend` | 0 errors, 0 warnings |
| Backend Lint | ESLint | `npm run lint:backend` | 0 errors, 0 warnings |
| Frontend Typecheck | TypeScript (`tsc`) | `npm run typecheck:frontend` | 0 type errors (`strict: true`) |
| Backend Typecheck | TypeScript (`tsc`) | `npm run typecheck:backend` | 0 type errors (`strict: true`) |
| Backend Unit Tests | Jest | `npm run test:backend` | 100% tests passing |
| Frontend Unit Tests | Vitest | `npm run test:frontend` | 100% tests passing |
| Backend Build | Nest CLI / TSC | `npm run build:backend` | Clean `dist/` compilation |
| Frontend Build | Next.js | `npm run build:frontend` | Clean `.next/` compilation |
