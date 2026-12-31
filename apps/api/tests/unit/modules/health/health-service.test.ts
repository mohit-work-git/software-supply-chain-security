import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "../../../../src/db/prisma-client.js";
import { HealthService } from "../../../../src/modules/health/health-service.js";

test("health check reports the database as down when the query fails", async () => {
  const prisma = {
    $queryRaw: async () => {
      throw new Error("database unavailable");
    },
  } as unknown as PrismaClient;

  const health = await new HealthService(prisma).check();
  assert.equal(health.status, "error");
  assert.equal(health.database, "down");
});
