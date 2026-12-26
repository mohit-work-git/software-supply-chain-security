import type { DatabaseClient } from "../db/prisma.js";
import { PrismaAdvisoryRepository } from "./advisory-repository.js";
import { PrismaAlertRepository } from "./alert-repository.js";
import { PrismaAuditRepository } from "./audit-repository.js";
import { PrismaDependencyRepository } from "./dependency-repository.js";
import { PrismaFindingRepository } from "./finding-repository.js";
import { PrismaLoginOtpRepository } from "./login-otp-repository.js";
import { PrismaPackageChangeRepository } from "./package-change-repository.js";
import { PrismaPendingRegistrationRepository } from "./pending-registration-repository.js";
import { PrismaProjectRepository } from "./project-repository.js";
import { PrismaScanRunRepository } from "./scan-run-repository.js";
import { PrismaUserRepository } from "./user-repository.js";

export function createPrismaRepositories(prisma: DatabaseClient) {
  return {
    users: new PrismaUserRepository(prisma),
    loginOtps: new PrismaLoginOtpRepository(prisma),
    pendingRegistrations: new PrismaPendingRegistrationRepository(prisma),
    projects: new PrismaProjectRepository(prisma),
    dependencies: new PrismaDependencyRepository(prisma),
    advisories: new PrismaAdvisoryRepository(prisma),
    findings: new PrismaFindingRepository(prisma),
    scanRuns: new PrismaScanRunRepository(prisma),
    alerts: new PrismaAlertRepository(prisma),
    auditLogs: new PrismaAuditRepository(prisma),
    packageChanges: new PrismaPackageChangeRepository(prisma),
  };
}

export type AppRepositories = ReturnType<typeof createPrismaRepositories>;
