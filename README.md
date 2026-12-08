# Satellite Telemetry API

A modular TypeScript REST API for managing, filtering, and persisting satellite telemetry data during runtime.

## Purpose

The **Satellite Telemetry API** serves as the backend for a Satellite Telemetry Dashboard. It enables operators and client applications to ingest, query, filter, paginate, and remove telemetry records reported by orbital satellites—including satellite identifier, timestamp, altitude, velocity, and health status.

### Key Features

- **RESTful CRUD Endpoints**: Create, list, fetch by ID, and delete satellite telemetry entries.
- **Filtering & Pagination**: Filter telemetry records by `satelliteId` and `status`, with configurable `page` and `limit` pagination metadata.
- **Strict Input Validation**: Enforces valid ISO 8601 timestamps, positive finite numbers for `altitude` and `velocity`, and non-empty string identifiers/statuses.
- **In-Memory Runtime Storage**: Fast in-memory `Map`-backed repository behind a clean interface, keeping data persistent throughout server runtime while remaining straightforward to swap for a persistent database (e.g., SQLite or PostgreSQL).
- **Modular TypeScript Architecture**: Separated into routes, controllers, services, repositories, validators, and centralized error-handling middleware.
- **Automated Testing**: Comprehensive unit and HTTP integration tests covering endpoints, filtering, pagination, and edge cases.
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

Base URL (default): `http://localhost:3000`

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

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- (Optional) Docker & Docker Compose

### Local Development

```bash
# Install dependencies
npm install

# Run in development mode with live reload
npm run dev

# Type-check and build for production
npm run build

# Start production server
npm start
```

### Running Tests

```bash
# Run all unit and API tests
npm test
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker compose up --build

# Or build and run directly with Docker
docker build -t satellite-telemetry-api .
docker run -p 3000:3000 satellite-telemetry-api
```
