import assert from "node:assert/strict";
import test from "node:test";
import { ValidationError } from "../../../../src/errors/app-error.js";
import { parseManifest } from "../../../../src/modules/dependencies/manifest-parser.js";

test("parseManifest reads production and development dependencies", () => {
  const parsed = parseManifest({
    dependencies: { lodash: "^4.17.21" },
    devDependencies: { typescript: "^5.8.3" },
  });
  assert.deepEqual(parsed, [
    { packageName: "lodash", installPath: "lodash", scope: "PROD", declaredRange: "^4.17.21" },
    { packageName: "typescript", installPath: "typescript", scope: "DEV", declaredRange: "^5.8.3" },
  ]);
});

test("parseManifest accepts scoped package names", () => {
  const parsed = parseManifest({ dependencies: { "@types/node": "^22.15.21" } });
  assert.equal(parsed[0]?.packageName, "@types/node");
});

test("parseManifest rejects invalid package names", () => {
  const invalidNames = ["../evil", "bad pkg", "a".repeat(215), "lodash\u0000"];

  for (const packageName of invalidNames) {
    assert.throws(
      () => parseManifest({ dependencies: { [packageName]: "1.0.0" } }),
      ValidationError,
    );
  }
});

test("parseManifest rejects invalid dependency versions", () => {
  const invalidVersions = [null, 123, {}, [], ""];

  for (const declaredRange of invalidVersions) {
    assert.throws(
      () => parseManifest({ dependencies: { lodash: declaredRange } }),
      ValidationError,
    );
  }
});

test("parseManifest rejects dependencies that are not objects", () => {
  assert.throws(() => parseManifest({ dependencies: "lodash" }), ValidationError);
  assert.throws(() => parseManifest({ dependencies: ["lodash"] }), ValidationError);
});
