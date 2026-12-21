import assert from "node:assert/strict";
import test from "node:test";
import { PasswordHasher } from "../../../src/crypto/password-hasher.js";

const TEST_ROUNDS = 10;

test("password hasher stores a hash that is not the plain password", async () => {
  const hasher = new PasswordHasher(TEST_ROUNDS);
  const passwordHash = await hasher.hash("Password123");

  assert.notEqual(passwordHash, "Password123");
  assert.equal(await hasher.verify("Password123", passwordHash), true);
  assert.equal(await hasher.verify("wrong-password", passwordHash), false);
});
