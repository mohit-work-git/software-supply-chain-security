import assert from "node:assert/strict";
import test from "node:test";
import { isCronAuthorized } from "../../../src/jobs/cron-auth.js";

const cronSecret = "test-cron-secret";

test("accepts the matching cron bearer token", () => {
  assert.equal(isCronAuthorized(`Bearer ${cronSecret}`, cronSecret), true);
});

test("rejects a missing cron secret or header", () => {
  assert.equal(isCronAuthorized(`Bearer ${cronSecret}`, ""), false);
  assert.equal(isCronAuthorized(undefined, cronSecret), false);
});

test("rejects a cron token that does not match", () => {
  assert.equal(isCronAuthorized("Bearer other-secret", cronSecret), false);
});
