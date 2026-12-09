import { ApiError } from '../src/errors/apiError';
import { InMemoryTelemetryRepository } from '../src/repositories/telemetryRepository';
import { TelemetryService } from '../src/services/telemetryService';
import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  isValidIso8601DateTime,
  validateCreateTelemetry,
  validateTelemetryQuery,
} from '../src/validators/telemetryValidator';

describe('isValidIso8601DateTime', () => {
  it('accepts valid ISO 8601 datetimes with Z and timezone offsets', () => {
    expect(isValidIso8601DateTime('2026-01-15T10:30:00Z')).toBe(true);
    expect(isValidIso8601DateTime('2026-01-15T10:30:00.123Z')).toBe(true);
    expect(isValidIso8601DateTime('2026-01-15T10:30:00+02:00')).toBe(true);
    expect(isValidIso8601DateTime('2026-01-15T10:30:00-07:30')).toBe(true);
    expect(isValidIso8601DateTime('2024-02-29T23:59:59Z')).toBe(true); // Leap year
  });

  it('rejects invalid formats and impossible calendar dates', () => {
    expect(isValidIso8601DateTime('2026-01-15')).toBe(false); // Missing time
    expect(isValidIso8601DateTime('2026-01-15T10:30:00')).toBe(false); // Missing timezone
    expect(isValidIso8601DateTime('2026-02-29T10:30:00Z')).toBe(false); // Non-leap year
    expect(isValidIso8601DateTime('2026-02-30T10:30:00Z')).toBe(false); // Invalid calendar date
    expect(isValidIso8601DateTime('2026-13-01T10:30:00Z')).toBe(false); // Invalid month
    expect(isValidIso8601DateTime('2026-01-15T25:00:00Z')).toBe(false); // Invalid hour
    expect(isValidIso8601DateTime('2026-01-15T10:30:00+25:00')).toBe(false); // Invalid offset
    expect(isValidIso8601DateTime('not-a-timestamp')).toBe(false);
  });
});

describe('telemetryValidator', () => {
  it('validates and trims a valid create payload', () => {
    const result = validateCreateTelemetry({
      satelliteId: '  SAT-001  ',
      timestamp: '2026-01-15T10:30:00Z',
      altitude: 540.5,
      velocity: 7.66,
      status: ' healthy ',
    });

    expect(result).toEqual({
      satelliteId: 'SAT-001',
      timestamp: '2026-01-15T10:30:00Z',
      altitude: 540.5,
      velocity: 7.66,
      status: 'healthy',
    });
  });

  it('throws ApiError with field details for invalid altitude, velocity, and timestamp', () => {
    try {
      validateCreateTelemetry({
        satelliteId: '',
        timestamp: '2026-02-30T00:00:00Z',
        altitude: 0,
        velocity: -5,
        status: 'healthy',
      });
      fail('Expected validateCreateTelemetry to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      const apiErr = error as ApiError;
      expect(apiErr.statusCode).toBe(400);
      expect(apiErr.details?.map((d) => d.field)).toEqual(
        expect.arrayContaining(['satelliteId', 'timestamp', 'altitude', 'velocity'])
      );
    }
  });

  it('applies pagination defaults and validates query parameters', () => {
    expect(validateTelemetryQuery({})).toEqual({
      satelliteId: undefined,
      status: undefined,
      page: DEFAULT_PAGE,
      limit: DEFAULT_LIMIT,
    });

    expect(
      validateTelemetryQuery({
        satelliteId: ' SAT-1 ',
        status: ' critical ',
        page: '2',
        limit: '15',
      })
    ).toEqual({
      satelliteId: 'SAT-1',
      status: 'critical',
      page: 2,
      limit: 15,
    });

    expect(() => validateTelemetryQuery({ page: '0' })).toThrow(ApiError);
    expect(() => validateTelemetryQuery({ limit: '101' })).toThrow(ApiError);
    expect(() => validateTelemetryQuery({ page: 'abc' })).toThrow(ApiError);
  });
});

describe('InMemoryTelemetryRepository & TelemetryService', () => {
  it('returns defensive copies so external mutations do not alter stored records', () => {
    const repo = new InMemoryTelemetryRepository();
    const service = new TelemetryService(repo);

    const created = service.addTelemetry({
      satelliteId: 'SAT-001',
      timestamp: '2026-01-15T10:30:00Z',
      altitude: 500,
      velocity: 7.5,
      status: 'healthy',
    });

    created.status = 'mutated';

    const fetched = service.getTelemetryById(created.id);
    expect(fetched.status).toBe('healthy');
  });

  it('filters and paginates records accurately', () => {
    const repo = new InMemoryTelemetryRepository();
    const service = new TelemetryService(repo);

    for (let i = 1; i <= 5; i += 1) {
      service.addTelemetry({
        satelliteId: i % 2 === 0 ? 'SAT-002' : 'SAT-001',
        timestamp: `2026-01-15T10:0${i}:00Z`,
        altitude: 500 + i,
        velocity: 7.5,
        status: i <= 3 ? 'healthy' : 'critical',
      });
    }

    const filtered = service.listTelemetry({
      satelliteId: 'SAT-001',
      status: 'HEALTHY',
      page: 1,
      limit: 1,
    });

    expect(filtered.data).toHaveLength(1);
    expect(filtered.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    });
  });

  it('throws 404 ApiError when retrieving or deleting a non-existent entry', () => {
    const service = new TelemetryService(new InMemoryTelemetryRepository());

    expect(() => service.getTelemetryById('missing-id')).toThrow(ApiError);
    expect(() => service.deleteTelemetryById('missing-id')).toThrow(ApiError);
  });
});
