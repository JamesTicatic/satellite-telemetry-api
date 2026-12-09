# Satellite Telemetry API

A modular TypeScript REST API for managing, filtering, and persisting satellite telemetry data during runtime.

**Live Production API (Swagger UI):** [https://satellite-telemetry-api.vercel.app/](https://satellite-telemetry-api.vercel.app/)

## Purpose

The **Satellite Telemetry API** serves as the backend for a Satellite Telemetry Dashboard. It enables operators and client applications to ingest, query, filter, paginate, and remove telemetry records reported by orbital satellites—including satellite identifier, timestamp, altitude, velocity, and health status.

### Key Features

- **RESTful CRUD Endpoints**: Create, list, fetch by ID, and delete satellite telemetry entries.
- **Filtering & Pagination**: Filter telemetry records by `satelliteId` and `status`, with configurable `page` and `limit` pagination metadata.
- **Strict Input Validation**: Enforces valid ISO 8601 timestamps, positive finite numbers for `altitude` and `velocity`, and non-empty string identifiers/statuses.
- **In-Memory Runtime Storage**: Fast in-memory `Map`-backed repository behind a clean interface, keeping data persistent throughout server runtime while remaining straightforward to swap for a persistent database (e.g., SQLite or PostgreSQL).
- **Modular TypeScript Architecture**: Separated into routes, controllers, services, repositories, validators, and centralized error-handling middleware.
- **Automated Testing**: Comprehensive unit and HTTP integration tests covering endpoints, filtering, pagination, and edge cases.
- **OpenAPI 3.0 & Interactive Swagger UI**: Self-hosted OpenAPI `3.0.3` specification (`GET /openapi.json`) and interactive browser explorer served at both `GET /` and `GET /api-docs`.
- **Docker Ready**: Multi-stage `Dockerfile` and `docker-compose.yml` for reproducible containerized deployment.

---

## Data Model

Each telemetry entry has the following structure:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "satelliteId": "SAT-001",
  "timestamp": "2026-01-15T10:30:00.000Z",
  "altitude": 540.5,
  "velocity": 7.66,
  "status": "healthy"
}
```

| Field | Type | Validation Rules |
| :--- | :--- | :--- |
| `id` | `string` (UUID) | Server-generated unique identifier |
| `satelliteId` | `string` | Required, non-empty string |
| `timestamp` | `string` | Required, valid ISO 8601 datetime with timezone (e.g., `2026-01-15T10:30:00Z` or `2026-01-15T10:30:00+02:00`) |
| `altitude` | `number` | Required, finite positive number (`> 0`) |
| `velocity` | `number` | Required, finite positive number (`> 0`) |
| `status` | `string` | Required, non-empty string (e.g., `"healthy"`, `"warning"`, `"critical"`) |

---

## API Endpoints

- **Local Base URL**: `http://localhost:3000`
- **Production Base URL**: `https://satellite-telemetry-api.vercel.app`
- **Interactive Swagger UI**: `/` or `/api-docs`
- **OpenAPI 3.0 JSON Spec**: `/openapi.json`

### 1. Health Check

`GET /health`

Returns service health status for monitoring and container health checks.

**Response (`200 OK`)**

```json
{
  "status": "ok"
}
```

---

### 2. Retrieve Telemetry Entries

`GET /telemetry`

Retrieves stored telemetry records with optional filtering and pagination.

**Query Parameters**

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `satelliteId` | `string` | — | Filter entries matching the exact satellite ID |
| `status` | `string` | — | Filter entries by health status (case-insensitive, e.g., `healthy`, `critical`) |
| `page` | `integer` | `1` | 1-based page number (must be `>= 1`) |
| `limit` | `integer` | `20` | Number of entries per page (`1` to `100`) |

**Example Request**

```bash
curl "http://localhost:3000/telemetry?satelliteId=SAT-001&status=healthy&page=1&limit=10"
```

**Response (`200 OK`)**

```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "satelliteId": "SAT-001",
      "timestamp": "2026-01-15T10:30:00.000Z",
      "altitude": 540.5,
      "velocity": 7.66,
      "status": "healthy"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

**Error Responses**

- `400 Bad Request` — Invalid pagination parameters (e.g., non-integer `page`, `page < 1`, or `limit > 100`).

---

### 3. Add a New Telemetry Entry

`POST /telemetry`

Validates and stores a new satellite telemetry entry.

**Request Body (`application/json`)**

```json
{
  "satelliteId": "SAT-001",
  "timestamp": "2026-01-15T10:30:00Z",
  "altitude": 540.5,
  "velocity": 7.66,
  "status": "healthy"
}
```

**Response (`201 Created`)**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "satelliteId": "SAT-001",
  "timestamp": "2026-01-15T10:30:00Z",
  "altitude": 540.5,
  "velocity": 7.66,
  "status": "healthy"
}
```

**Error Responses**

- `400 Bad Request` — Missing fields, invalid ISO 8601 `timestamp`, non-positive `altitude` or `velocity`, or malformed JSON.

---

### 4. Retrieve a Telemetry Entry by ID

`GET /telemetry/:id`

Fetches a single telemetry entry by its unique `id`.

**Response (`200 OK`)**

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "satelliteId": "SAT-001",
  "timestamp": "2026-01-15T10:30:00Z",
  "altitude": 540.5,
  "velocity": 7.66,
  "status": "healthy"
}
```

**Error Responses**

- `404 Not Found` — No telemetry entry exists with the specified `id`.

---

### 5. Delete a Telemetry Entry by ID

`DELETE /telemetry/:id`

Deletes a specific telemetry entry by its unique `id`.

**Response (`204 No Content`)**

Empty response body indicating successful deletion.

**Error Responses**

- `404 Not Found` — No telemetry entry exists with the specified `id`.

---

## Error Response Format

All error responses follow a consistent JSON structure:

```json
{
  "error": "Validation Error",
  "message": "Invalid telemetry payload",
  "details": [
    {
      "field": "altitude",
      "message": "altitude must be a positive number"
    }
  ]
}
```

---

## Approach & Assumptions

### Architectural Approach

- **Layered Separation of Concerns**: Request routing (`src/routes`), HTTP translation (`src/controllers`), business logic (`src/services`), data persistence (`src/repositories`), schema validation (`src/validators`), and centralized error formatting (`src/middleware`) are decoupled into dedicated modules.
- **Testable App Factory**: `createApp()` accepts an injected `TelemetryRepository`, allowing automated integration tests to spin up isolated Express instances without port collisions or shared global state.
- **Swappable In-Memory Persistence**: `InMemoryTelemetryRepository` uses a `Map<string, TelemetryEntry>` for `O(1)` lookup and deletion by ID while preserving insertion order throughout server runtime. It returns defensive copies to prevent external mutation and implements `TelemetryRepository` so replacing it with SQLite or PostgreSQL requires no controller or service changes.

### Key Assumptions

- **Timestamps**: `timestamp` must be a full ISO 8601 datetime with an explicit timezone (`Z` or `±HH:MM`) and a real calendar date (e.g., impossible dates like `2026-02-30T10:00:00Z` are rejected rather than rolled over).
- **Physical Quantities**: `altitude` (e.g., km) and `velocity` (e.g., km/s) must be strictly positive, finite numbers (`> 0`).
- **Filtering Semantics**: `satelliteId` matches exact trimmed identifiers, whereas `status` filtering is case-insensitive (`?status=CRITICAL` matches `"critical"`) and accepts any non-empty health status string (e.g., `"healthy"`, `"warning"`, `"critical"`).
- **Paginated Collection Envelope**: `GET /telemetry` returns `{ data, pagination }` with defaults `page=1` and `limit=20` (maximum `100`) so clients receive total counts and page navigation metadata alongside results.
- **Idempotent Deletion Semantics**: `DELETE /telemetry/:id` returns `204 No Content` when an entry is removed and `404 Not Found` if the ID does not exist.

---

## Getting Started

### Prerequisites

- Node.js (v14.18+ or Node 20 LTS recommended) and npm
- (Optional) Docker & Docker Compose

### Quick Start (Local)

```bash
# Install dependencies, compile TypeScript, and start the server on http://localhost:3000
npm install && npm start
```

Additional development scripts:

```bash
# Run in development mode with live reload
npm run dev

# Type-check without emitting files
npm run typecheck

# Compile TypeScript to dist/
npm run build
```

### Testing the Application

The test suite uses **Jest** and **Supertest** to verify both unit-level validation/service behavior (`tests/telemetry.unit.test.ts`) and end-to-end HTTP endpoints (`tests/telemetry.api.test.ts`):

```bash
# Run all unit and API integration tests
npm test

# Run tests with coverage report
npm run test:coverage
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker compose up --build

# Or build and run directly with Docker
docker build -t satellite-telemetry-api .
docker run -p 3000:3000 satellite-telemetry-api
```

---

## Querying `localhost` Directly

Once the server is running (`npm start` or `docker compose up`), you can exercise every endpoint directly against `http://localhost:3000`.

### macOS / Linux / Git Bash (`curl`)

```bash
# 1. Verify service health
curl -i http://localhost:3000/health

# 2. Add a telemetry entry (copy the returned "id" for steps 4 and 5)
curl -i -X POST http://localhost:3000/telemetry \
  -H "Content-Type: application/json" \
  -d '{
    "satelliteId": "SAT-001",
    "timestamp": "2026-01-15T10:30:00Z",
    "altitude": 540.5,
    "velocity": 7.66,
    "status": "healthy"
  }'

# 3. Query all telemetry, or filter by satelliteId, status, and pagination
curl "http://localhost:3000/telemetry"
curl "http://localhost:3000/telemetry?satelliteId=SAT-001&status=healthy&page=1&limit=10"

# 4. Retrieve a single entry by ID (replace <ID> with the UUID from step 2)
curl -i http://localhost:3000/telemetry/<ID>

# 5. Delete an entry by ID
curl -i -X DELETE http://localhost:3000/telemetry/<ID>
```

### Windows Terminal / PowerShell (`curl.exe`)

*(In PowerShell, use `curl.exe` rather than the `curl` alias, and pipe JSON via `-d "@-"` to avoid quote stripping.)*

```powershell
# 1. Verify service health
curl.exe -i http://localhost:3000/health

# 2. Add a telemetry entry (copy the returned "id" for steps 4 and 5)
'{"satelliteId":"SAT-001","timestamp":"2026-01-15T10:30:00Z","altitude":540.5,"velocity":7.66,"status":"healthy"}' | curl.exe -i -X POST http://localhost:3000/telemetry -H "Content-Type: application/json" -d "@-"

# 3. Query all telemetry, or filter by satelliteId, status, and pagination
curl.exe "http://localhost:3000/telemetry"
curl.exe "http://localhost:3000/telemetry?satelliteId=SAT-001&status=healthy&page=1&limit=10"

# 4. Retrieve a single entry by ID (replace <ID> with the UUID from step 2)
curl.exe -i http://localhost:3000/telemetry/<ID>

# 5. Delete an entry by ID
curl.exe -i -X DELETE http://localhost:3000/telemetry/<ID>
```

---

## Postman Collection (`Local` vs. `Production`)

A ready-to-run Postman v2.1 collection and environment files are included in [`postman/`](./postman):

- [`postman/Satellite-Telemetry-API.postman_collection.json`](./postman/Satellite-Telemetry-API.postman_collection.json) — End-to-end CRUD workflow (auto-captures `{{telemetryId}}` from `POST /telemetry` for `GET /:id` and `DELETE /:id`) plus negative validation contract checks (`400` / `404`).
- [`postman/Local.postman_environment.json`](./postman/Local.postman_environment.json) — Selects `env = local` (`http://localhost:3000`).
- [`postman/Production.postman_environment.json`](./postman/Production.postman_environment.json) — Selects `env = prod` (`https://satellite-telemetry-api.vercel.app`).

### Switching Between Local and Production

Both local (`http://localhost:3000`) and production (`https://satellite-telemetry-api.vercel.app`) URLs are locked inside the collection pre-request script so the production URL cannot be accidentally edited:

1. **Via Postman Environment Dropdown (Recommended)**:
   - Import all three JSON files in `postman/`.
   - Switch Postman's top-right **Environment** selector between **`Satellite Telemetry - Local`** and **`Satellite Telemetry - Production`**.
2. **Via Single Collection Variable (No Environment Import Required)**:
   - Open the **Satellite Telemetry API** collection → **Variables** tab and set `env` to `local` or `prod`.

### Running via Newman CLI (Optional)

```bash
# Run against Local (http://localhost:3000)
npx newman run postman/Satellite-Telemetry-API.postman_collection.json \
  -e postman/Local.postman_environment.json

# Run against Production (https://satellite-telemetry-api.vercel.app)
npx newman run postman/Satellite-Telemetry-API.postman_collection.json \
  -e postman/Production.postman_environment.json
```

---

## Companion Frontend Dashboard

- **Live Frontend Demo:** [https://satellite-telemetry-frontend.vercel.app/](https://satellite-telemetry-frontend.vercel.app/)

