import assert from "node:assert/strict";
import test from "node:test";
import { parseManifest } from "../../../../src/modules/dependencies/manifest-parser.js";

test("parseManifest keeps prod and dev dependencies and ignores peer packages", () => {
  const parsed = parseManifest({
    dependencies: { lodash: "^4.17.15", express: "^4.18.2" },
    devDependencies: { typescript: "~5.4.0" },
    peerDependencies: { react: "^19.0.0" },
    optionalDependencies: { fsevents: "^2.3.0" },
  });

  assert.deepEqual(parsed, [
    { packageName: "lodash", scope: "PROD", declaredRange: "^4.17.15" },
    { packageName: "express", scope: "PROD", declaredRange: "^4.18.2" },
    { packageName: "typescript", scope: "DEV", declaredRange: "~5.4.0" },
  ]);
});
