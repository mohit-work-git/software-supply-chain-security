import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { LOG_MESSAGES } from "./constants/index.js";
import { prisma } from "./db/prisma.js";
import { logger } from "./logger/logger.js";

const { app, rescanJob, inviteKeyMigrator } = createApp();

export default app;

await inviteKeyMigrator.migrateStoredInvites();

const server = app.listen(env.port, () => {
  logger.info({ port: env.port }, LOG_MESSAGES.API_LISTENING);
  rescanJob.start();
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, LOG_MESSAGES.API_SHUTDOWN);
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
