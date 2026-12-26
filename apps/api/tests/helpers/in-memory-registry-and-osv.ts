import { found, missing } from "../../src/repositories/lookup.js";
import type { IPackageRegistry } from "../../src/adapters/npm-registry/package-registry.js";
import type {
  AdvisoryRecord,
  IVulnerabilitySource,
  VulnerabilityQuery,
} from "../../src/adapters/osv/vulnerability-source.js";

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

export class FakeVulnerabilitySource implements IVulnerabilitySource {
  constructor(
    private readonly advisoriesByPackage: Record<string, AdvisoryRecord[]> = {},
    private readonly shouldFail = false,
  ) {}

  async queryBatch(queries: VulnerabilityQuery[]): Promise<AdvisoryRecord[][]> {
    if (this.shouldFail) {
      throw new Error("OSV unavailable");
    }
    return queries.map((query) => this.advisoriesByPackage[query.packageName] ?? []);
  }
}

export function lodashAdvisory(): AdvisoryRecord {
  return {
    osvId: "GHSA-TEST-LODASH",
    summary: "Prototype pollution",
    aliases: ["CVE-TEST-1"],
    severity: found("HIGH"),
    fixedVersion: found("4.17.22"),
    rawPayload: { id: "GHSA-TEST-LODASH" },
  };
}

export { missing };
