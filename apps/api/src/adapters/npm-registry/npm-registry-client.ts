import { logger } from "../../logger/logger.js";
import type { IPackageRegistry } from "./package-registry.js";

const REQUEST_TIMEOUT_MS = 10_000;

export class NpmRegistryClient implements IPackageRegistry {
  constructor(private readonly registryUrl: string) {}

  async listVersions(packageName: string): Promise<string[]> {
    const encodedName = encodeURIComponent(packageName).replace("%40", "@");
    const response = await fetch(`${this.registryUrl}/${encodedName}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 404) {
      return [];
    }

    if (!response.ok) {
      logger.warn(
        { packageName, status: response.status },
        "npm registry lookup failed",
      );
      return [];
    }

    const payload = (await response.json()) as { versions?: Record<string, unknown> };
    return Object.keys(payload.versions ?? {});
  }
}
