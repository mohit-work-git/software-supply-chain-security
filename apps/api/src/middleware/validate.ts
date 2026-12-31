import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ERROR_MESSAGES } from "../constants/index.js";
import { ValidationError } from "../errors/app-error.js";

export function validateBody(schema: ZodType) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(request.body);

    if (!parsed.success) {
      next(new ValidationError(parsed.error.issues[0]?.message ?? ERROR_MESSAGES.INVALID_BODY));
      return;
    }

    request.body = parsed.data;
    next();
  };
}

export function validateQuery(schema: ZodType) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(request.query);

    if (!parsed.success) {
      next(
        new ValidationError(parsed.error.issues[0]?.message ?? ERROR_MESSAGES.INVALID_QUERY),
      );
      return;
    }

    response.locals.validatedQuery = parsed.data;
    next();
  };
}

export function validateParams(schema: ZodType) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(request.params);

    if (!parsed.success) {
      next(new ValidationError(parsed.error.issues[0]?.message ?? ERROR_MESSAGES.INVALID_PARAMS));
      return;
    }

    request.params = parsed.data as Request["params"];
    next();
  };
}
