import type { Request, Response } from "express";
import { ERROR_CODES, routeNotFoundMessage } from "../constants/index.js";

export function notFoundHandler(request: Request, response: Response): void {
  response.status(404).json({
    error: {
      code: ERROR_CODES.NOT_FOUND,
      message: routeNotFoundMessage(request.method, request.path),
    },
  });
}
