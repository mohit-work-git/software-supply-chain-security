import type { UserProfileDto } from "@sscs/shared";
import type { PrismaClient } from "../../db/prisma-client.js";
import { ERROR_MESSAGES } from "../../constants/index.js";
import type { PasswordHasher } from "../../crypto/password-hasher.js";
import { withTransaction } from "../../db/transaction.js";
import { NotFoundError, UnauthorizedError } from "../../errors/app-error.js";
import type { UserRepository } from "../../repositories/user-repository.js";

export class AccountService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async getProfile(userId: string): Promise<UserProfileDto> {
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

  async deleteAccount(userId: string, password: string) {
    const userLookup = await this.users.findById(userId);
    if (!userLookup.found) {
      throw new NotFoundError(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    const passwordMatches = await this.passwordHasher.verify(password, userLookup.record.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    await withTransaction(this.prisma, async (repositories) => {
      await repositories.projects.deleteOwnedBy(userId);
      await repositories.users.delete(userId);
    });
  }
}
