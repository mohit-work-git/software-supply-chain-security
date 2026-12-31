import type { NextFunction, Request, Response } from "express";
import { Prisma } from "../db/prisma-client.js";
import { ERROR_CODES, ERROR_MESSAGES, UNIQUE_CONSTRAINT_CODE } from "../constants/index.js";
import { LOG_MESSAGES } from "../constants/messages.js";
import { AppError } from "../errors/app-error.js";
import { logger } from "../logger/logger.js";

export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
): void {
  const parserError = toBodyParserError(error);
  if (parserError) {
    response.status(parserError.statusCode).json({
      error: { code: parserError.code, message: parserError.message },
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === UNIQUE_CONSTRAINT_CODE
  ) {
    response.status(409).json({
      error: {
        code: ERROR_CODES.CONFLICT,
        message: ERROR_MESSAGES.UNIQUE_CONFLICT,
      },
    });
    return;
  }

  logger.error({ err: error }, LOG_MESSAGES.UNHANDLED_ERROR);
  response.status(500).json({
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: ERROR_MESSAGES.INTERNAL_ERROR,
    },
  });
}

const BODY_PARSER_ERRORS = new Map<string, AppError>([
  ["entity.parse.failed", new AppError(400, ERROR_CODES.VALIDATION_ERROR, ERROR_MESSAGES.INVALID_JSON)],
  ["entity.too.large", new AppError(413, ERROR_CODES.VALIDATION_ERROR, ERROR_MESSAGES.REQUEST_BODY_TOO_LARGE)],
  ["charset.unsupported", new AppError(415, ERROR_CODES.VALIDATION_ERROR, ERROR_MESSAGES.UNSUPPORTED_BODY_ENCODING)],
  ["encoding.unsupported", new AppError(415, ERROR_CODES.VALIDATION_ERROR, ERROR_MESSAGES.UNSUPPORTED_BODY_ENCODING)],
]);

function toBodyParserError(error: unknown): AppError | undefined {
  if (!(error instanceof Error) || !("type" in error) || typeof error.type !== "string") {
    return undefined;
  }
  return BODY_PARSER_ERRORS.get(error.type);
}
