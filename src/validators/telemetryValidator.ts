import { z } from 'zod';
import { ApiError, ValidationIssue } from '../errors/apiError';
import { CreateTelemetryInput, TelemetryQueryOptions } from '../models/telemetry';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

/**
 * Strict ISO 8601 datetime pattern requiring a full date, time, and timezone
 * designator ('Z' or '±HH:MM'), with optional fractional seconds.
 */
const ISO_8601_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(?:Z|([+-])(\d{2}):(\d{2}))$/;

/**
 * Validates that a string is both syntactically and calendrically a valid
 * ISO 8601 datetime. Checking calendar bounds explicitly prevents JavaScript's
 * Date parser from silently rolling over invalid dates such as Feb 30.
 */
export function isValidIso8601DateTime(value: string): boolean {
  const match = ISO_8601_DATETIME_REGEX.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHours = match[8] !== undefined ? Number(match[8]) : 0;
  const offsetMinutes = match[9] !== undefined ? Number(match[9]) : 0;

  if (month < 1 || month > 12) {
    return false;
  }

  // Day 0 of the following month yields the exact number of days in `month` (leap-year aware).
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day < 1 || day > daysInMonth) {
    return false;
  }

  if (hour > 23 || minute > 59 || second > 59) {
    return false;
  }

  if (offsetHours > 23 || offsetMinutes > 59) {
    return false;
  }

  return !Number.isNaN(Date.parse(value));
}

const createTelemetrySchema = z.object({
  satelliteId: z
    .string({
      required_error: 'satelliteId is required',
      invalid_type_error: 'satelliteId must be a string',
    })
    .trim()
    .min(1, 'satelliteId must not be empty'),
  timestamp: z
    .string({
      required_error: 'timestamp is required',
      invalid_type_error: 'timestamp must be a string',
    })
    .refine(isValidIso8601DateTime, {
      message:
        'timestamp must be a valid ISO 8601 datetime with timezone (e.g., 2026-01-15T10:30:00Z)',
    }),
  altitude: z
    .number({
      required_error: 'altitude is required',
      invalid_type_error: 'altitude must be a number',
    })
    .finite('altitude must be a finite number')
    .positive('altitude must be a positive number'),
  velocity: z
    .number({
      required_error: 'velocity is required',
      invalid_type_error: 'velocity must be a number',
    })
    .finite('velocity must be a finite number')
    .positive('velocity must be a positive number'),
  status: z
    .string({
      required_error: 'status is required',
      invalid_type_error: 'status must be a string',
    })
    .trim()
    .min(1, 'status must not be empty'),
});

/**
 * Helper to validate optional positive integer query parameters such as `page` and `limit`.
 */
function positiveIntQueryParam(fieldName: string, defaultValue: number, maxValue?: number) {
  return z
    .union([z.string(), z.undefined()])
    .transform((val) => (val === undefined || val.trim() === '' ? undefined : val.trim()))
    .refine((val) => val === undefined || /^\d+$/.test(val), {
      message: `${fieldName} must be a positive integer`,
    })
    .transform((val) => (val === undefined ? defaultValue : Number(val)))
    .refine((num) => num >= 1, {
      message: `${fieldName} must be at least 1`,
    })
    .refine((num) => (maxValue === undefined ? true : num <= maxValue), {
      message: `${fieldName} must not exceed ${maxValue}`,
    });
}

const optionalFilterString = z
  .union([z.string(), z.undefined()])
  .transform((val) => {
    if (val === undefined) {
      return undefined;
    }
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  });

const telemetryQuerySchema = z.object({
  satelliteId: optionalFilterString,
  status: optionalFilterString,
  page: positiveIntQueryParam('page', DEFAULT_PAGE),
  limit: positiveIntQueryParam('limit', DEFAULT_LIMIT, MAX_LIMIT),
});

function formatZodIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'body',
    message: issue.message,
  }));
}

/**
 * Validates and normalizes the request payload for POST /telemetry.
 */
export function validateCreateTelemetry(payload: unknown): CreateTelemetryInput {
  const result = createTelemetrySchema.safeParse(payload);
  if (!result.success) {
    throw ApiError.validation('Invalid telemetry payload', formatZodIssues(result.error));
  }
  return result.data;
}

/**
 * Validates and applies defaults to query parameters for GET /telemetry.
 */
export function validateTelemetryQuery(query: unknown): TelemetryQueryOptions {
  const result = telemetryQuerySchema.safeParse(query);
  if (!result.success) {
    throw ApiError.validation('Invalid query parameters', formatZodIssues(result.error));
  }
  return result.data;
}
