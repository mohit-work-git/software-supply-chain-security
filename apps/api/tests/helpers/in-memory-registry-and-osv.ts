import type { IPackageRegistry } from "../../src/adapters/npm-registry/package-registry.js";

export class FakePackageRegistry implements IPackageRegistry {
  constructor(
    private readonly versionsByPackage: Record<string, string[]> = {},
    private readonly shouldFail = false,
  ) {}

  async listVersions(packageName: string): Promise<string[]> {
    if (this.shouldFail) {
      throw new Error(`registry unavailable for ${packageName}`);
    }
    return this.versionsByPackage[packageName] ?? [];
  }
}
