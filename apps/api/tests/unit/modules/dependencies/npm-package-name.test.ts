import assert from "node:assert/strict";
import test from "node:test";
import { isValidNpmPackageName } from "../../../../src/modules/dependencies/npm-package-name.js";

test("isValidNpmPackageName accepts ordinary and scoped names", () => {
  assert.equal(isValidNpmPackageName("lodash"), true);
  assert.equal(isValidNpmPackageName("@types/node"), true);
  assert.equal(isValidNpmPackageName("a".repeat(214)), true);
});

test("isValidNpmPackageName rejects traversal, spaces, length, and null bytes", () => {
  assert.equal(isValidNpmPackageName("../evil"), false);
  assert.equal(isValidNpmPackageName("bad pkg"), false);
  assert.equal(isValidNpmPackageName("a".repeat(215)), false);
  assert.equal(isValidNpmPackageName("lodash\u0000"), false);
});
