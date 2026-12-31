import assert from "node:assert/strict";
import test from "node:test";
import { isCronAuthorized } from "../../../src/jobs/cron-auth.js";

test("cron auth accepts a matching bearer secret", () => {
  assert.equal(isCronAuthorized("Bearer test-cron-secret", "test-cron-secret"), true);
});

test("cron auth rejects a missing or wrong secret", () => {
  assert.equal(isCronAuthorized(undefined, "test-cron-secret"), false);
  assert.equal(isCronAuthorized("Bearer other", "test-cron-secret"), false);
  assert.equal(isCronAuthorized("Bearer test-cron-secret", ""), false);
});
