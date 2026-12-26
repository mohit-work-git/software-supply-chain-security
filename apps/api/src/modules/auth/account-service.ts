import type { PrismaClient } from "@prisma/client";
import { ERROR_MESSAGES } from "../../constants/index.js";
import { withTransaction } from "../../db/transaction.js";
import { NotFoundError } from "../../errors/app-error.js";
import type { UserRepository } from "../../repositories/user-repository.js";

export class AccountService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly users: UserRepository,
  ) {}

  async getProfile(userId: string) {
    const userLookup = await this.users.findById(userId);
    if (!userLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    const user = userLookup.record;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }

  async deleteAccount(userId: string) {
    const userLookup = await this.users.findById(userId);
    if (!userLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    await withTransaction(this.prisma, async (repositories) => {
      await repositories.projects.deleteOwnedBy(userId);
      await repositories.users.delete(userId);
    });
  }
}
