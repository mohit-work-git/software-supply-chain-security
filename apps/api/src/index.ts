import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./db/prisma.js";
import { RescanJob } from "./jobs/rescan-job.js";
import { logger } from "./logger/logger.js";

const { app, scanService, projects } = createApp();

export default app;

if (!process.env.VERCEL) {
  const rescanJob = new RescanJob(projects, scanService, env.rescanIntervalHours);
  const server = app.listen(env.port, () => {
    logger.info({ port: env.port }, "API listening");
    rescanJob.start();
  });

  async function shutdown(signal: string): Promise<void> {
    logger.info({ signal }, "Shutting down API");
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  }

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}
