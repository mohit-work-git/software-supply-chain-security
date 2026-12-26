import { z } from "zod";
import {
  ERROR_MESSAGES,
  HTTP_NOT_FOUND,
  NPM_REGISTRY_TIMEOUT_MS,
  NPM_SCOPED_PACKAGE_ENCODED_AT,
  NPM_SCOPE_PREFIX,
} from "../../constants/index.js";
import { LOG_MESSAGES } from "../../constants/messages.js";
import { logger } from "../../logger/logger.js";
import type { IPackageRegistry } from "./package-registry.js";

const registryPayloadSchema = z.object({
  versions: z.record(z.string(), z.unknown()).optional(),
});

export class NpmRegistryClient implements IPackageRegistry {
  constructor(private readonly registryUrl: string) {}

  async listVersions(packageName: string): Promise<string[]> {
    const encodedName = encodeURIComponent(packageName).replace(
      NPM_SCOPED_PACKAGE_ENCODED_AT,
      NPM_SCOPE_PREFIX,
    );
    const response = await fetch(`${this.registryUrl}/${encodedName}`, {
      signal: AbortSignal.timeout(NPM_REGISTRY_TIMEOUT_MS),
    });

    if (response.status === HTTP_NOT_FOUND) {
      return [];
    }

    if (!response.ok) {
      logger.warn({ packageName, status: response.status }, LOG_MESSAGES.REGISTRY_LOOKUP_FAILED);
      throw new Error(`${ERROR_MESSAGES.REGISTRY_UNAVAILABLE}: ${packageName}`);
    }

    const parsed = registryPayloadSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new Error(`${ERROR_MESSAGES.REGISTRY_PAYLOAD_INVALID}: ${packageName}`);
    }
    return Object.keys(parsed.data.versions ?? {});
  }
}
