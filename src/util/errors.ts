export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, statusCode: number, code: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

function isUniqueViolationError(error: unknown, constraint?: string): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }
  const code = "code" in error ? error.code : undefined;
  if (code !== "23505") {
    return false;
  }
  if (!constraint) {
    return true;
  }
  const name = "constraint" in error ? error.constraint : undefined;
  return name === constraint;
}

export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  if (isUniqueViolationError(error, constraint)) {
    return true;
  }
  if (!error || typeof error !== "object" || !("cause" in error)) {
    return false;
  }
  return isUniqueViolationError(error.cause, constraint);
}

