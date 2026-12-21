import assert from "node:assert/strict";
import test from "node:test";
import { readLockfileVersion } from "../../../../src/modules/dependencies/lockfile-reader.js";

test("readLockfileVersion returns the packages map version", () => {
  const lookup = readLockfileVersion(
    { packages: { "node_modules/lodash": { version: "4.17.20" } } },
    "lodash",
  );

  assert.deepEqual(lookup, { found: true, record: "4.17.20" });
});

test("readLockfileVersion reports a missing package as not found", () => {
  const lookup = readLockfileVersion(
    { packages: { "node_modules/lodash": { version: "4.17.20" } } },
    "express",
  );

  assert.deepEqual(lookup, { found: false });
});
