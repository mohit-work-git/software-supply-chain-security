import assert from "node:assert/strict";
import test from "node:test";
import { InviteKeyProtector } from "../../../src/crypto/invite-key-protector.js";

const protector = new InviteKeyProtector("test-invite-secret-value");

test("invite lookup hashes are stable and hide the plaintext key", () => {
  const inviteKey = "4f2c1a9b8d7e6c5a4b3c2d1e0f9a8b7c";
  const lookupHash = protector.lookupHash(inviteKey);
  assert.equal(lookupHash, protector.lookupHash(inviteKey));
  assert.notEqual(lookupHash, inviteKey);
});

test("invite cipher round-trips the plaintext key", () => {
  const inviteKey = "4f2c1a9b8d7e6c5a4b3c2d1e0f9a8b7c";
  assert.equal(protector.decrypt(protector.encrypt(inviteKey)), inviteKey);
});

test("reveal returns a legacy plaintext key when no cipher is stored", () => {
  assert.equal(
    protector.reveal({ lookupHash: "legacy-invite-key", cipher: null }),
    "legacy-invite-key",
  );
});
