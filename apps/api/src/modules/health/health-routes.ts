import { Router } from "express";
import { HEALTH_STATUS, HTTP_STATUS } from "../../constants/index.js";
import { asyncHandler } from "../../http/async-handler.js";
import type { HealthService } from "./health-service.js";

export function createHealthRouter(healthService: HealthService) {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (_request, response) => {
      const health = await healthService.check();
      const statusCode =
        health.database === HEALTH_STATUS.DATABASE_UP
          ? HTTP_STATUS.OK
          : HTTP_STATUS.SERVICE_UNAVAILABLE;
      response.status(statusCode).json(health);
    }),
  );

  return router;
}
