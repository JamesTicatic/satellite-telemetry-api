export interface ValidationIssue {
  field: string;
  message: string;
}

/**
 * Application-level HTTP error used across validators, services, and middleware
 * to produce consistent JSON error responses.
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errorType: string;
  public readonly details?: ValidationIssue[];

  constructor(
    statusCode: number,
    errorType: string,
    message: string,
    details?: ValidationIssue[]
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errorType = errorType;
    this.details = details;
    // Restore prototype chain when compiling to ES5/ES2020 targets in TypeScript.
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static validation(message: string, details: ValidationIssue[]): ApiError {
    return new ApiError(400, 'Validation Error', message, details);
  }

  static badRequest(message: string): ApiError {
    return new ApiError(400, 'Bad Request', message);
  }

  static notFound(message: string): ApiError {
    return new ApiError(404, 'Not Found', message);
  }
}
