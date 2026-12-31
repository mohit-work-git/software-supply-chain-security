import { ERROR_CODES, ERROR_MESSAGES } from "../constants/index.js";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, ERROR_CODES.VALIDATION_ERROR, message);
    this.name = "ValidationError";
  }
}

export class IncorrectPasswordError extends AppError {
  constructor() {
    super(400, ERROR_CODES.INCORRECT_PASSWORD, ERROR_MESSAGES.INCORRECT_PASSWORD);
    this.name = "IncorrectPasswordError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = ERROR_MESSAGES.AUTHENTICATION_REQUIRED) {
    super(401, ERROR_CODES.UNAUTHORIZED, message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = ERROR_MESSAGES.ACCESS_DENIED) {
    super(403, ERROR_CODES.FORBIDDEN, message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, ERROR_CODES.NOT_FOUND, message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, ERROR_CODES.CONFLICT, message);
    this.name = "ConflictError";
  }
}

export class EmailDeliveryError extends AppError {
  constructor(message: string = ERROR_MESSAGES.EMAIL_DELIVERY_FAILED) {
    super(502, ERROR_CODES.EMAIL_DELIVERY_FAILED, message);
    this.name = "EmailDeliveryError";
  }
}

const BAD_GATEWAY_STATUS = 502;

export class AiExplanationError extends AppError {
  constructor(message: string, options?: ErrorOptions) {
    super(BAD_GATEWAY_STATUS, ERROR_CODES.AI_EXPLANATION_FAILED, message);
    this.name = "AiExplanationError";
    if (options?.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = ERROR_MESSAGES.RATE_LIMITED) {
    super(429, ERROR_CODES.RATE_LIMITED, message);
    this.name = "RateLimitError";
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string = ERROR_MESSAGES.DATABASE_UNAVAILABLE) {
    super(503, ERROR_CODES.SERVICE_UNAVAILABLE, message);
    this.name = "ServiceUnavailableError";
  }
}
