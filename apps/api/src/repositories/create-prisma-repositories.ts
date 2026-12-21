import type { PrismaClient } from "@prisma/client";
import { PrismaAuditRepository } from "./audit-repository.js";
import { PrismaLoginOtpRepository } from "./login-otp-repository.js";
import { PrismaProjectRepository } from "./project-repository.js";
import { PrismaUserRepository } from "./user-repository.js";

export function createPrismaRepositories(prisma: PrismaClient) {
  return {
    users: new PrismaUserRepository(prisma),
    loginOtps: new PrismaLoginOtpRepository(prisma),
    projects: new PrismaProjectRepository(prisma),
    auditLogs: new PrismaAuditRepository(prisma),
  };
}

export type AppRepositories = ReturnType<typeof createPrismaRepositories>;
