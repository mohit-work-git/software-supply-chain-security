import assert from "node:assert/strict";
import test from "node:test";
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
