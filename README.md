# Court Reporting Workflow Manager

A fullstack workflow system for managing court transcription jobs — assigning reporters, reviewing transcripts, and calculating payments.

## Tech Stack

| Layer           | Technology                         |
| --------------- | ---------------------------------- |
| Backend         | Node.js, TypeScript, Express       |
| ORM             | Prisma                             |
| Database        | PostgreSQL                         |
| Frontend        | React, TypeScript, Vite            |
| Testing         | Vitest, Supertest, Testing Library |
| Package Manager | pnpm                               |

## Project Structure

```
reporting-workflow/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # Database schema
│   └── src/
│       ├── routes/
│       │   ├── jobs.ts         # Job endpoints
│       │   ├── reporters.ts    # Reporter endpoints
│       │   └── editors.ts      # Editor endpoints
│       ├── utils/
│       │   ├── payment.ts      # Payment calculation logic
│       │   └── status.ts       # Status transition validation
│       ├── __tests__/          # Backend unit & integration tests
│       ├── index.ts            # Express app entry point
│       ├── prisma.ts           # Prisma client singleton
│       └── seed.ts             # Demo data seeder
└── frontend/
    └── src/
        ├── components/
        │   ├── JobsView.tsx
        │   ├── ReportersView.tsx
        │   ├── EditorsView.tsx
        │   └── Modal.tsx
        ├── __tests__/          # Frontend component & unit tests
        ├── api.ts              # Typed API client
        └── App.tsx
```

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm
- PostgreSQL instance

### 1. Configure environment

Copy and edit the backend env file:

```bash
cp backend/.env.example backend/.env
```

Set your database connection string:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/reporting_workflow"
PORT=3001
```

### 2. Install dependencies

```bash
# Backend
cd backend && pnpm install

# Frontend
cd ../frontend && pnpm install
```

### 3. Run database migrations

```bash
cd backend
pnpm db:migrate     # creates tables
pnpm db:generate    # generates Prisma client
pnpm db:seed        # loads demo reporters and editors
```

### 4. Start development servers

Open two terminals:

```bash
# Terminal 1 — API server (http://localhost:3001)
cd backend && pnpm dev

# Terminal 2 — UI (http://localhost:5173)
cd frontend && pnpm dev
```

Or from the root:

```bash
pnpm dev:backend   # backend only
pnpm dev:frontend  # frontend only
```

## Database Schema

```
reporters
  id, name, location, available, rate_per_minute, created_at

editors
  id, name, flat_fee, available, created_at

jobs
  id, case_name, duration, location (physical|remote),
  status, reporter_id, editor_id, created_at
```

## Job Lifecycle

```
NEW → ASSIGNED → TRANSCRIBED → REVIEWED → COMPLETED
```

| Transition             | Requirement                            |
| ---------------------- | -------------------------------------- |
| NEW → ASSIGNED         | Reporter must be assigned first        |
| TRANSCRIBED → REVIEWED | Editor must be assigned first          |
| All others             | Sequential — no skipping or going back |

## REST API

Base URL: `http://localhost:3001/api`

### Jobs

| Method  | Endpoint                    | Description                     |
| ------- | --------------------------- | ------------------------------- |
| `GET`   | `/jobs`                     | List all jobs with payment info |
| `POST`  | `/jobs`                     | Create a job                    |
| `GET`   | `/jobs/:id`                 | Get a single job                |
| `PATCH` | `/jobs/:id/status`          | Advance job status              |
| `POST`  | `/jobs/:id/assign-reporter` | Assign a reporter               |
| `POST`  | `/jobs/:id/assign-editor`   | Assign an editor                |
| `GET`   | `/jobs/:id/payment`         | Get payment breakdown           |

**Create job body:**

```json
{
  "case_name": "Smith v. Jones",
  "duration": 90,
  "location": "physical"
}
```

**Update status body:**

```json
{ "status": "ASSIGNED" }
```

**Assign reporter/editor body:**

```json
{ "reporter_id": 1 }
{ "editor_id": 2 }
```

### Reporters

| Method  | Endpoint         | Description                                |
| ------- | ---------------- | ------------------------------------------ |
| `GET`   | `/reporters`     | List all reporters                         |
| `POST`  | `/reporters`     | Add a reporter                             |
| `PATCH` | `/reporters/:id` | Update reporter (e.g. toggle availability) |

**Create reporter body:**

```json
{
  "name": "Alice Santoso",
  "location": "Jakarta",
  "rate_per_minute": 2000
}
```

### Editors

| Method  | Endpoint       | Description                              |
| ------- | -------------- | ---------------------------------------- |
| `GET`   | `/editors`     | List all editors                         |
| `POST`  | `/editors`     | Add an editor                            |
| `PATCH` | `/editors/:id` | Update editor (e.g. toggle availability) |

**Create editor body:**

```json
{
  "name": "Eka Putri",
  "flat_fee": 150000
}
```

## Payment Calculation

```
Reporter pay  = duration (minutes) × rate_per_minute (IDR)
Editor pay    = flat_fee per job (IDR)
Total         = reporter_pay + editor_pay
```

Example: 90-minute job with reporter at 2,000 IDR/min + editor flat fee of 150,000 IDR:

```
Reporter pay  = 90 × 2,000 = 180,000 IDR
Editor pay    = 150,000 IDR
Total         = 330,000 IDR
```

## Reporter Assignment Logic

- **Physical jobs** — available reporters in the same city are listed first in the assignment UI.
- **Remote jobs** — any available reporter can be assigned.
- Reporters marked as unavailable are excluded from the assignment list.

## Running Tests

```bash
# Run all tests (backend + frontend)
pnpm test

# Backend only
pnpm test:backend

# Frontend only
pnpm test:frontend

# Watch mode (run from each subdirectory)
cd backend  && pnpm test:watch
cd frontend && pnpm test:watch
```

---

## Unit Tests

### Overview

| Layer    | Framework                | Total Tests |
| -------- | ------------------------ | ----------- |
| Backend  | Vitest + Supertest       | 38          |
| Frontend | Vitest + Testing Library | 24          |

---

### Backend Tests

Located in `backend/src/__tests__/`.

Prisma is fully mocked in all route tests — no database connection required to run tests.

#### `payment.test.ts` — 5 tests

Tests the pure `calcPayment(job)` utility function in isolation.

| Test                   | Description                                      |
| ---------------------- | ------------------------------------------------ |
| No reporter, no editor | Returns all zeros                                |
| Reporter only          | `reporter_pay = duration × ratePerMinute`        |
| Editor only            | `editor_pay = flatFee`, reporter_pay stays 0     |
| Both assigned          | Sums correctly, currency is `IDR`                |
| Zero-duration job      | Reporter pay is 0, editor flat fee still applies |

#### `status.test.ts` — 9 tests

Tests the pure `validateTransition(ctx)` utility function.

| Test                                  | Description                           |
| ------------------------------------- | ------------------------------------- |
| NEW → ASSIGNED with reporter          | Returns `null` (valid)                |
| NEW → ASSIGNED without reporter       | Returns `NEEDS_REPORTER`              |
| ASSIGNED → TRANSCRIBED                | Returns `null` (no editor needed yet) |
| TRANSCRIBED → REVIEWED with editor    | Returns `null` (valid)                |
| TRANSCRIBED → REVIEWED without editor | Returns `NEEDS_EDITOR`                |
| REVIEWED → COMPLETED                  | Returns `null` (valid)                |
| NEW → TRANSCRIBED (skip)              | Returns `NOT_SEQUENTIAL`              |
| ASSIGNED → NEW (backwards)            | Returns `NOT_SEQUENTIAL`              |
| COMPLETED → COMPLETED                 | Returns `NOT_SEQUENTIAL`              |

#### `jobs.test.ts` — 12 tests

Tests all job route handlers via Supertest with Prisma mocked.

| Test                                             | Description                                    |
| ------------------------------------------------ | ---------------------------------------------- |
| `GET /jobs`                                      | Returns array with `payment` field on each job |
| `POST /jobs` — valid                             | 201 with job and payment info                  |
| `POST /jobs` — missing `case_name`               | 400 with error                                 |
| `POST /jobs` — invalid location                  | 400, error mentions `physical`/`remote`        |
| `PATCH /jobs/:id/status` — no reporter           | 400, message mentions reporter                 |
| `PATCH /jobs/:id/status` — skip status           | 400 "Invalid transition"                       |
| `PATCH /jobs/:id/status` — unknown value         | 400                                            |
| `PATCH /jobs/:id/status` — valid transition      | 200 with updated status                        |
| `POST /jobs/:id/assign-reporter` — job COMPLETED | 400 "NEW or ASSIGNED"                          |
| `POST /jobs/:id/assign-editor` — job is NEW      | 400 "TRANSCRIBED or REVIEWED"                  |
| `GET /jobs/:id/payment` — with reporter          | 200, correct IDR amounts                       |
| `GET /jobs/:id/payment` — unknown job            | 404                                            |

#### `reporters.test.ts` — 6 tests

Tests reporter route handlers with Prisma mocked.

| Test                                         | Description                |
| -------------------------------------------- | -------------------------- |
| `GET /reporters`                             | Returns array of reporters |
| `POST /reporters` — valid                    | 201 with reporter object   |
| `POST /reporters` — missing name             | 400 with error             |
| `POST /reporters` — missing location         | 400                        |
| `PATCH /reporters/:id` — toggle availability | 200 with updated value     |
| `PATCH /reporters/:id` — unknown ID          | 404                        |

#### `editors.test.ts` — 6 tests

Tests editor route handlers with Prisma mocked.

| Test                                       | Description              |
| ------------------------------------------ | ------------------------ |
| `GET /editors`                             | Returns array of editors |
| `POST /editors` — valid                    | 201 with editor object   |
| `POST /editors` — missing name             | 400 with error           |
| `PATCH /editors/:id` — toggle availability | 200 with updated value   |
| `PATCH /editors/:id` — unknown ID          | 404                      |

---

### Frontend Tests

Located in `frontend/src/__tests__/`.

All API calls are mocked with `vi.mock('../api')` — tests run entirely in jsdom without a network.

#### `api.test.ts` — 6 tests

Tests pure utility exports from `api.ts`.

| Test                      | Description                                       |
| ------------------------- | ------------------------------------------------- |
| `formatIDR(0)`            | Output contains `0`                               |
| `formatIDR(150000)`       | Output contains `150` and `IDR`/`Rp`              |
| `formatIDR(1500000)`      | Correct thousands grouping, no fractional digits  |
| `STATUS_ORDER` length     | Exactly 5 entries                                 |
| `STATUS_ORDER` first/last | Starts with `NEW`, ends with `COMPLETED`          |
| `STATUS_ORDER` ordering   | `ASSIGNED` index is less than `TRANSCRIBED` index |

#### `JobsView.test.tsx` — 8 tests

| Test                    | Description                                        |
| ----------------------- | -------------------------------------------------- |
| Renders job table       | Shows case name, duration, and status badge        |
| Empty state             | Shows "No jobs yet" when list is empty             |
| Opens create modal      | Clicking "+ New Job" shows the modal               |
| Closes modal on Cancel  | Modal is removed from DOM                          |
| Create form submit      | Calls `api.jobs.create` with correct payload       |
| Assign reporter button  | Shown for jobs without a reporter                  |
| Reporter name shown     | Displays name when reporter is already assigned    |
| Advance button disabled | Disabled when reporter is required for next status |

#### `ReportersView.test.tsx` — 5 tests

| Test                   | Description                                                 |
| ---------------------- | ----------------------------------------------------------- |
| Renders reporters list | Shows name, location, and availability                      |
| Empty state            | Shows "No reporters" message                                |
| Opens add modal        | Clicking "+ Add Reporter" shows the form                    |
| Toggle availability    | Calls `api.reporters.update` with toggled value             |
| Create reporter        | Calls `api.reporters.create` with correct name and location |

#### `EditorsView.test.tsx` — 5 tests

| Test                 | Description                                   |
| -------------------- | --------------------------------------------- |
| Renders editors list | Shows name and availability                   |
| Empty state          | Shows "No editors" message                    |
| Opens add modal      | Clicking "+ Add Editor" shows the form        |
| Toggle availability  | Calls `api.editors.update` with toggled value |
| Create editor        | Calls `api.editors.create` with correct name  |
