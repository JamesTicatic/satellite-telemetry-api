/**
 * Represents a single satellite telemetry record persisted by the API.
 */
export interface TelemetryEntry {
  id: string;
  satelliteId: string;
  timestamp: string;
  altitude: number;
  velocity: number;
  status: string;
}

/**
 * Payload required to create a new telemetry entry (server assigns `id`).
 */
export type CreateTelemetryInput = Omit<TelemetryEntry, 'id'>;

/**
 * Validated filter and pagination parameters for listing telemetry records.
 */
export interface TelemetryQueryOptions {
  satelliteId?: string;
  status?: string;
  page: number;
  limit: number;
}

/**
 * Pagination metadata returned alongside paginated collections.
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Standard response envelope for GET /telemetry.
 */
export interface PaginatedTelemetryResponse {
  data: TelemetryEntry[];
  pagination: PaginationMeta;
}
