import { ERROR_MESSAGES } from "../../constants/index.js";
import { NotFoundError } from "../../errors/app-error.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { UserRepository } from "../../repositories/user-repository.js";

export class AccountService {
  constructor(
    private readonly users: UserRepository,
    private readonly projects: ProjectRepository,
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

    await this.projects.deleteOwnedBy(userId);
    await this.users.delete(userId);
  }
}
