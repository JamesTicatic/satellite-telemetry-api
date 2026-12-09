import { randomUUID } from 'crypto';
import { ApiError } from '../errors/apiError';
import {
  CreateTelemetryInput,
  PaginatedTelemetryResponse,
  TelemetryEntry,
  TelemetryQueryOptions,
} from '../models/telemetry';
import { TelemetryRepository } from '../repositories/telemetryRepository';

/**
 * Encapsulates business logic for satellite telemetry operations, including
 * ID generation, filtering, pagination, and not-found enforcement.
 */
export class TelemetryService {
  constructor(private readonly repository: TelemetryRepository) {}

  /**
   * Creates and persists a new telemetry entry with a server-generated UUID.
   */
  addTelemetry(input: CreateTelemetryInput): TelemetryEntry {
    const entry: TelemetryEntry = {
      id: randomUUID(),
      ...input,
    };

    return this.repository.create(entry);
  }

  /**
   * Retrieves telemetry records matching optional filters and applies
   * 1-based page/limit pagination.
   */
  listTelemetry(options: TelemetryQueryOptions): PaginatedTelemetryResponse {
    const { satelliteId, status, page, limit } = options;
    const normalizedStatus = status?.toLowerCase();

    const filtered = this.repository.findAll().filter((entry) => {
      if (satelliteId !== undefined && entry.satelliteId !== satelliteId) {
        return false;
      }
      if (normalizedStatus !== undefined && entry.status.toLowerCase() !== normalizedStatus) {
        return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const data = filtered.slice(startIndex, startIndex + limit);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && total > 0,
      },
    };
  }

  /**
   * Retrieves a single telemetry record by ID or throws 404 if absent.
   */
  getTelemetryById(id: string): TelemetryEntry {
    const entry = this.repository.findById(id);
    if (!entry) {
      throw ApiError.notFound(`Telemetry entry with id '${id}' not found`);
    }
    return entry;
  }

  /**
   * Deletes a telemetry record by ID or throws 404 if absent.
   */
  deleteTelemetryById(id: string): void {
    const deleted = this.repository.deleteById(id);
    if (!deleted) {
      throw ApiError.notFound(`Telemetry entry with id '${id}' not found`);
    }
  }
}
