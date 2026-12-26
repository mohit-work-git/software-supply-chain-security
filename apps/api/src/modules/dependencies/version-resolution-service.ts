import semver from "semver";
import { DependencySource, ResolutionStatus } from "@sscs/shared";
import type { IPackageRegistry } from "../../adapters/npm-registry/package-registry.js";
import { readLockfileVersion } from "./lockfile-reader.js";

export type ResolvedDependency = {
  resolvedVersion: string | null;
  source: typeof DependencySource.LOCKFILE | typeof DependencySource.REGISTRY | null;
  resolutionStatus: typeof ResolutionStatus.RESOLVED | typeof ResolutionStatus.UNRESOLVED;
};

export type VersionResolutionRequest = {
  packageName: string;
  declaredRange: string;
  packageLock?: Record<string, unknown>;
  installPath?: string;
};

export class VersionResolutionService {
  constructor(private readonly packageRegistry: IPackageRegistry) {}

  async resolve(request: VersionResolutionRequest): Promise<ResolvedDependency> {
    const lockfileVersion = readLockfileVersion(
      request.packageLock,
      request.packageName,
      request.installPath,
    );
    if (
      lockfileVersion.found &&
      semver.valid(lockfileVersion.record) &&
      semver.satisfies(lockfileVersion.record, request.declaredRange, { includePrerelease: false })
    ) {
      return {
        resolvedVersion: lockfileVersion.record,
        source: DependencySource.LOCKFILE,
        resolutionStatus: ResolutionStatus.RESOLVED,
      };
    }

    const publishedVersions = await this.packageRegistry.listVersions(request.packageName);
    const highestSatisfying = semver.maxSatisfying(publishedVersions, request.declaredRange, {
      includePrerelease: false,
    });

    if (!highestSatisfying) {
      return {
        resolvedVersion: null,
        source: null,
        resolutionStatus: ResolutionStatus.UNRESOLVED,
      };
    }

    return {
      resolvedVersion: highestSatisfying,
      source: DependencySource.REGISTRY,
      resolutionStatus: ResolutionStatus.RESOLVED,
    };
  }
}
