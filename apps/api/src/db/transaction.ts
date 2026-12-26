import type { PrismaClient } from "./prisma-client.js";
import { TRANSACTION_TIMEOUT_MS } from "../constants/index.js";
import {
  createPrismaRepositories,
  type AppRepositories,
} from "../repositories/create-prisma-repositories.js";

export function withTransaction<T>(
  prisma: PrismaClient,
  work: (repositories: AppRepositories) => Promise<T>,
): Promise<T> {
  return prisma.$transaction((tx) => work(createPrismaRepositories(tx)), {
    timeout: TRANSACTION_TIMEOUT_MS,
  });
}
