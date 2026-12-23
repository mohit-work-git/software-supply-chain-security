import type { Request, Response } from "express";
import app from "../apps/api/dist/serverless.js";

export default function handler(request: Request, response: Response) {
  if (!request.url?.startsWith("/api")) {
    request.url = `/api${request.url ?? ""}`;
  }

  return app(request, response);
}
