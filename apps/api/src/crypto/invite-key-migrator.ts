import { LOG_MESSAGES } from "../constants/index.js";
import { logger } from "../logger/logger.js";
import type { ProjectRepository } from "../repositories/project-repository.js";
import { InviteKeyProtector, LegacyJwtInviteKeyProtector } from "./invite-key-protector.js";

export class InviteKeyMigrator {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly inviteKeyProtector: InviteKeyProtector,
    private readonly legacyJwtProtector: LegacyJwtInviteKeyProtector,
  ) {}

  async migrateStoredInvites(): Promise<void> {
    const storedInvites = await this.projects.listStoredInvites();
    for (const stored of storedInvites) {
      await this.migrateOne(stored);
    }
  }

  private async migrateOne(stored: {
    projectId: string;
    lookupHash: string;
    cipher: string | null;
    expiresAt: Date | null;
  }): Promise<void> {
    if (!stored.expiresAt) {
      return;
    }

    const inviteKey = this.recoverInviteKey(stored);
    if (!inviteKey) {
      return;
    }

    const lookupHash = this.inviteKeyProtector.lookupHash(inviteKey);
    if (stored.cipher && stored.lookupHash === lookupHash) {
      return;
    }

    await this.projects.saveInviteKey({
      projectId: stored.projectId,
      lookupHash,
      cipher: this.inviteKeyProtector.encrypt(inviteKey),
      expiresAt: stored.expiresAt,
    });
  }

  private recoverInviteKey(stored: {
    projectId: string;
    lookupHash: string;
    cipher: string | null;
  }): string | null {
    if (!stored.cipher) {
      return stored.lookupHash;
    }

    try {
      return this.inviteKeyProtector.decrypt(stored.cipher);
    } catch {
      return this.decryptLegacyCipher(stored);
    }
  }

  private decryptLegacyCipher(stored: { projectId: string; cipher: string | null }): string | null {
    if (!stored.cipher) {
      return null;
    }

    try {
      return this.legacyJwtProtector.decrypt(stored.cipher);
    } catch (error) {
      logger.error({ err: error, projectId: stored.projectId }, LOG_MESSAGES.INVITE_MIGRATION_FAILED);
      return null;
    }
  }
}
