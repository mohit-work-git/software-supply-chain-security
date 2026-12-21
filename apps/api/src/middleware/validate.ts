import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { ValidationError } from "../errors/app-error.js";

export function validateBody(schema: ZodType) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(request.body);

    if (!parsed.success) {
      next(new ValidationError(parsed.error.issues[0]?.message ?? "Invalid body"));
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
        new ValidationError(parsed.error.issues[0]?.message ?? "Invalid query"),
      );
      return;
    }

    // Express 5 exposes request.query as a getter, so parsed values live on locals.
    response.locals.validatedQuery = parsed.data;
    next();
  };
}
