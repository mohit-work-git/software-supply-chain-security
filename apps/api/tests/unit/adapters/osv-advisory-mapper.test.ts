import assert from "node:assert/strict";
import test from "node:test";
import { mapOsvAdvisory } from "../../../src/adapters/osv/osv-advisory-mapper.js";

test("mapOsvAdvisory reads aliases severity and fixed version from OSV payload", () => {
  const advisory = mapOsvAdvisory({
    id: "GHSA-35jh-r3h4-6jhm",
    summary: "command injection",
    aliases: ["CVE-2021-23337"],
    database_specific: { severity: "HIGH" },
    affected: [
      {
        package: { name: "lodash", ecosystem: "npm" },
        ranges: [{ events: [{ introduced: "0" }, { fixed: "4.17.21" }] }],
      },
    ],
  });

  assert.equal(advisory.osvId, "GHSA-35jh-r3h4-6jhm");
  assert.deepEqual(advisory.aliases, ["CVE-2021-23337"]);
  assert.deepEqual(advisory.severity, { found: true, record: "HIGH" });
  assert.deepEqual(advisory.fixedVersion, { found: true, record: "4.17.21" });
});

test("mapOsvAdvisory reports missing severity and fix as not found", () => {
  const advisory = mapOsvAdvisory({
    id: "GHSA-no-fix",
    summary: "no fix published",
    aliases: [],
    affected: [
      {
        package: { name: "lodash", ecosystem: "npm" },
        ranges: [{ events: [{ introduced: "0" }] }],
      },
    ],
  });

  assert.deepEqual(advisory.fixedVersion, { found: false });
  assert.deepEqual(advisory.severity, { found: false });
});
