import assert from "node:assert/strict";
import test from "node:test";
import { collectManifestDependencies, listLockfilePackages } from "../../../../src/modules/dependencies/lockfile-graph.js";
import { parseManifest } from "../../../../src/modules/dependencies/manifest-parser.js";

test("listLockfilePackages reads nested install paths", () => {
  const packages = listLockfilePackages({
    packages: {
      "": { name: "app" },
      "node_modules/lodash": { version: "4.17.21" },
      "node_modules/lodash/node_modules/ms": { version: "2.0.0" },
    },
  });

  assert.deepEqual(
    packages.map((entry) => entry.installPath),
    ["node_modules/lodash", "node_modules/lodash/node_modules/ms"],
  );
});

test("collectManifestDependencies keeps directs and adds nested lockfile packages", () => {
  const collected = collectManifestDependencies(
    parseManifest({ dependencies: { lodash: "^4.17.21" } }),
    {
      packages: {
        "node_modules/lodash": { version: "4.17.21" },
        "node_modules/lodash/node_modules/ms": { version: "2.0.0" },
      },
    },
  );

  assert.equal(collected.length, 2);
  assert.equal(collected[0]?.installPath, "node_modules/lodash");
  assert.equal(collected[0]?.declaredRange, "^4.17.21");
  assert.equal(collected[1]?.packageName, "ms");
  assert.equal(collected[1]?.installPath, "node_modules/lodash/node_modules/ms");
});
