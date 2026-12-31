import type { PrismaClient } from "../../db/prisma-client.js";
import { HEALTH_STATUS, LOG_MESSAGES, SERVICE_NAME } from "../../constants/index.js";
import { logger } from "../../logger/logger.js";

export class HealthService {
  constructor(private readonly prisma: PrismaClient) {}

  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: HEALTH_STATUS.OK,
        service: SERVICE_NAME,
        database: HEALTH_STATUS.DATABASE_UP,
      };
    } catch (error) {
      logger.error({ err: error }, LOG_MESSAGES.DATABASE_UNAVAILABLE);
      return {
        status: HEALTH_STATUS.ERROR,
        service: SERVICE_NAME,
        database: HEALTH_STATUS.DATABASE_DOWN,
      };
    }
  }
}
