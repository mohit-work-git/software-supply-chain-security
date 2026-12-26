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
