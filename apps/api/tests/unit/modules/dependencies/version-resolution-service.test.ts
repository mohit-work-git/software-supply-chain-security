import assert from "node:assert/strict";
import test from "node:test";
import { VersionResolutionService } from "../../../../src/modules/dependencies/version-resolution-service.js";

test("lockfile version wins and registry is not used", async () => {
  const registry = {
    listVersions: async () => {
      throw new Error("registry should not be called");
    },
  };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve("lodash", "^4.17.15", {
    packages: { "node_modules/lodash": { version: "4.17.20" } },
  });
  assert.equal(resolved.resolvedVersion, "4.17.20");
  assert.equal(resolved.source, "LOCKFILE");
  assert.equal(resolved.resolutionStatus, "RESOLVED");
});

test("lockfile version outside the declared range falls back to the registry", async () => {
  const registry = { listVersions: async () => ["4.17.20", "4.17.21"] };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve("lodash", "^4.17.21", {
    packages: { "node_modules/lodash": { version: "4.17.20" } },
  });
  assert.equal(resolved.resolvedVersion, "4.17.21");
  assert.equal(resolved.source, "REGISTRY");
});

test("registry resolution picks the highest satisfying version", async () => {
  const registry = { listVersions: async () => ["4.17.15", "4.17.20", "4.17.21", "5.0.0"] };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve("lodash", "^4.17.15");
  assert.equal(resolved.resolvedVersion, "4.17.21");
  assert.equal(resolved.source, "REGISTRY");
});

test("unsatisfied range is stored as unresolved", async () => {
  const registry = { listVersions: async () => ["1.0.0"] };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve("lodash", "^4.17.15");
  assert.equal(resolved.resolvedVersion, null);
  assert.equal(resolved.resolutionStatus, "UNRESOLVED");
});

test("registry outage fails resolution", async () => {
  const registry = {
    listVersions: async () => {
      throw new Error("registry down");
    },
  };
  const service = new VersionResolutionService(registry);
  await assert.rejects(() => service.resolve("lodash", "^4.17.15"));
});
