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
  const resolved = await service.resolve({
    packageName: "lodash",
    declaredRange: "^4.17.15",
    packageLock: { packages: { "node_modules/lodash": { version: "4.17.20" } } },
  });
  assert.equal(resolved.resolvedVersion, "4.17.20");
  assert.equal(resolved.source, "LOCKFILE");
  assert.equal(resolved.resolutionStatus, "RESOLVED");
});

test("lockfile version outside the declared range falls back to the registry", async () => {
  const registry = { listVersions: async () => ["4.17.20", "4.17.21"] };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve({
    packageName: "lodash",
    declaredRange: "^4.17.21",
    packageLock: { packages: { "node_modules/lodash": { version: "4.17.20" } } },
  });
  assert.equal(resolved.resolvedVersion, "4.17.21");
  assert.equal(resolved.source, "REGISTRY");
});

test("nested lockfile paths resolve the installed nested version", async () => {
  const registry = {
    listVersions: async () => {
      throw new Error("registry should not be called");
    },
  };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve({
    packageName: "ms",
    declaredRange: "2.0.0",
    installPath: "node_modules/lodash/node_modules/ms",
    packageLock: {
      packages: {
        "node_modules/ms": { version: "2.1.3" },
        "node_modules/lodash/node_modules/ms": { version: "2.0.0" },
      },
    },
  });
  assert.equal(resolved.resolvedVersion, "2.0.0");
  assert.equal(resolved.source, "LOCKFILE");
});

test("registry resolution picks the highest satisfying version", async () => {
  const registry = { listVersions: async () => ["4.17.15", "4.17.20", "4.17.21", "5.0.0"] };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve({ packageName: "lodash", declaredRange: "^4.17.15" });
  assert.equal(resolved.resolvedVersion, "4.17.21");
  assert.equal(resolved.source, "REGISTRY");
});

test("unsatisfied range is stored as unresolved", async () => {
  const registry = { listVersions: async () => ["1.0.0"] };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve({ packageName: "lodash", declaredRange: "^4.17.15" });
  assert.equal(resolved.resolvedVersion, null);
  assert.equal(resolved.resolutionStatus, "UNRESOLVED");
});

test("registry outage stores the dependency as unresolved", async () => {
  const registry = {
    listVersions: async () => {
      throw new Error("registry down");
    },
  };
  const service = new VersionResolutionService(registry);
  const resolved = await service.resolve({ packageName: "lodash", declaredRange: "^4.17.15" });
  assert.equal(resolved.resolvedVersion, null);
  assert.equal(resolved.resolutionStatus, "UNRESOLVED");
});
