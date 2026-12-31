import { Prisma, PrismaClient } from "./prisma-client.js";

export type DatabaseClient = PrismaClient | Prisma.TransactionClient;

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.VERCEL) {
  globalForPrisma.prisma = prisma;
}
