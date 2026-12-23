import type { PrismaClient } from "@prisma/client";
import { lookupFromNullable, type Lookup } from "./lookup.js";

export type PendingRegistrationRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  codeHash: string;
  expiresAt: Date;
  attemptCount: number;
  createdAt: Date;
};

export interface PendingRegistrationRepository {
  findByEmail(email: string): Promise<Lookup<PendingRegistrationRecord>>;
  replace(input: {
    name: string;
    email: string;
    passwordHash: string;
    codeHash: string;
    expiresAt: Date;
  }): Promise<PendingRegistrationRecord>;
  replaceOtp(
    email: string,
    codeHash: string,
    expiresAt: Date,
  ): Promise<PendingRegistrationRecord>;
  incrementAttempts(pendingId: string): Promise<PendingRegistrationRecord>;
  deleteByEmail(email: string): Promise<void>;
}

export class PrismaPendingRegistrationRepository
  implements PendingRegistrationRepository
{
  constructor(private readonly prisma: PrismaClient) {}

  async findByEmail(email: string): Promise<Lookup<PendingRegistrationRecord>> {
    const pending = await this.prisma.pendingRegistration.findUnique({
      where: { email },
    });
    return lookupFromNullable(pending);
  }

  async replace(input: {
    name: string;
    email: string;
    passwordHash: string;
    codeHash: string;
    expiresAt: Date;
  }): Promise<PendingRegistrationRecord> {
    return this.prisma.pendingRegistration.upsert({
      where: { email: input.email },
      update: {
        name: input.name,
        passwordHash: input.passwordHash,
        codeHash: input.codeHash,
        expiresAt: input.expiresAt,
        attemptCount: 0,
      },
      create: input,
    });
  }

  async replaceOtp(
    email: string,
    codeHash: string,
    expiresAt: Date,
  ): Promise<PendingRegistrationRecord> {
    return this.prisma.pendingRegistration.update({
      where: { email },
      data: { codeHash, expiresAt, attemptCount: 0 },
    });
  }

  async incrementAttempts(pendingId: string): Promise<PendingRegistrationRecord> {
    return this.prisma.pendingRegistration.update({
      where: { id: pendingId },
      data: { attemptCount: { increment: 1 } },
    });
  }

  async deleteByEmail(email: string): Promise<void> {
    await this.prisma.pendingRegistration.deleteMany({ where: { email } });
  }
}
