import type { OtpPurpose, PrismaClient } from "../db/prisma-client.js";
import type { DatabaseClient } from "../db/prisma.js";
import { lookupFromNullable, type Lookup } from "./lookup.js";

export type LoginOtpRecord = {
  id: string;
  userId: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: Date;
  attemptCount: number;
  consumedAt: Date | null;
  createdAt: Date;
};

export interface LoginOtpRepository {
  replaceActive(input: {
    userId: string;
    purpose: OtpPurpose;
    codeHash: string;
    expiresAt: Date;
  }): Promise<LoginOtpRecord>;
  findActiveByUserId(userId: string, purpose: OtpPurpose): Promise<Lookup<LoginOtpRecord>>;
  incrementAttempts(otpId: string): Promise<LoginOtpRecord>;
  consume(otpId: string, consumedAt: Date): Promise<boolean>;
  consumeAllActive(userId: string, consumedAt: Date): Promise<void>;
}

export class PrismaLoginOtpRepository implements LoginOtpRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async replaceActive(input: {
    userId: string;
    purpose: OtpPurpose;
    codeHash: string;
    expiresAt: Date;
  }): Promise<LoginOtpRecord> {
    return runOnClient(this.prisma, async (client) => {
      await client.loginOtp.updateMany({
        where: { userId: input.userId, purpose: input.purpose, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      return client.loginOtp.create({ data: input });
    });
  }

  async findActiveByUserId(
    userId: string,
    purpose: OtpPurpose,
  ): Promise<Lookup<LoginOtpRecord>> {
    const otp = await this.prisma.loginOtp.findFirst({
      where: {
        userId,
        purpose,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    return lookupFromNullable(otp);
  }

  async incrementAttempts(otpId: string): Promise<LoginOtpRecord> {
    return this.prisma.loginOtp.update({
      where: { id: otpId },
      data: { attemptCount: { increment: 1 } },
    });
  }

  async consume(otpId: string, consumedAt: Date): Promise<boolean> {
    const result = await this.prisma.loginOtp.updateMany({
      where: { id: otpId, consumedAt: null },
      data: { consumedAt },
    });
    return result.count === 1;
  }

  async consumeAllActive(userId: string, consumedAt: Date): Promise<void> {
    await this.prisma.loginOtp.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt },
    });
  }
}

async function runOnClient<T>(
  prisma: DatabaseClient,
  work: (client: DatabaseClient) => Promise<T>,
): Promise<T> {
  if (canStartTransaction(prisma)) {
    return prisma.$transaction((tx) => work(tx));
  }
  return work(prisma);
}

function canStartTransaction(prisma: DatabaseClient): prisma is PrismaClient {
  return "$transaction" in prisma;
}
