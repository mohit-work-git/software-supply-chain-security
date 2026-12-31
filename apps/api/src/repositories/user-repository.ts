import type { DatabaseClient } from "../db/prisma.js";
import { lookupFromNullable, type Lookup } from "./lookup.js";
import type { UserRecord } from "./records.js";

export interface UserRepository {
  findByEmail(email: string): Promise<Lookup<UserRecord>>;
  findById(userId: string): Promise<Lookup<UserRecord>>;
  create(input: { name: string; email: string; passwordHash: string }): Promise<UserRecord>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  incrementTokenVersion(userId: string): Promise<void>;
  delete(userId: string): Promise<void>;
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async findByEmail(email: string): Promise<Lookup<UserRecord>> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    return lookupFromNullable(user ? toUserRecord(user) : null);
  }

  async findById(userId: string): Promise<Lookup<UserRecord>> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return lookupFromNullable(user ? toUserRecord(user) : null);
  }

  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRecord> {
    const user = await this.prisma.user.create({ data: input });
    return toUserRecord(user);
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });
  }

  async incrementTokenVersion(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    });
  }

  async delete(userId: string): Promise<void> {
    await this.prisma.user.delete({ where: { id: userId } });
  }
}

function toUserRecord(user: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  tokenVersion: number;
  createdAt: Date;
}): UserRecord {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: user.passwordHash,
    tokenVersion: user.tokenVersion,
    createdAt: user.createdAt,
  };
}
