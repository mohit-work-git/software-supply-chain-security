import type { Request, Response } from "express";

export function notFoundHandler(request: Request, response: Response): void {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: `No route for ${request.method} ${request.path}`,
    },
  });
}
