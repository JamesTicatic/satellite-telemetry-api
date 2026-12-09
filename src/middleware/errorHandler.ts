import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../errors/apiError';

interface JsonSyntaxError extends SyntaxError {
  status?: number;
  body?: unknown;
}

/**
 * Fallback middleware for unmatched routes.
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

/**
 * Centralized Express error handler translating ApiError, malformed JSON,
 * and unexpected runtime errors into a consistent JSON response contract.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Handle malformed JSON payloads rejected by express.json()
  if (
    err instanceof SyntaxError &&
    (err as JsonSyntaxError).status === 400 &&
    'body' in (err as JsonSyntaxError)
  ) {
    res.status(400).json({
      error: 'Bad Request',
      message: 'Malformed JSON in request body',
    });
    return;
  }

  if (err instanceof ApiError) {
    const body: Record<string, unknown> = {
      error: err.errorType,
      message: err.message,
    };

    if (err.details && err.details.length > 0) {
      body.details = err.details;
    }

    res.status(err.statusCode).json(body);
    return;
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
  });
}
