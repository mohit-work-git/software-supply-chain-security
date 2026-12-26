import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { API_PATHS, JSON_BODY_LIMIT } from "./constants/index.js";
import { prisma } from "./db/prisma.js";
import { logger } from "./logger/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found-handler.js";
import { createHealthRouter } from "./modules/health/health-routes.js";
import { HealthService } from "./modules/health/health-service.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(pinoHttp({ logger }));
  app.use(API_PATHS.HEALTH, createHealthRouter(new HealthService(prisma)));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app };
}
