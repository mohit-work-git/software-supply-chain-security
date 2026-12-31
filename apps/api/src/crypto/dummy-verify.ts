import { DUMMY_PASSWORD_HASH } from "../constants/index.js";
import type { PasswordHasher } from "./password-hasher.js";

export async function verifySecretOrDummy(
  passwordHasher: PasswordHasher,
  plainSecret: string,
  storedHash: string | undefined,
): Promise<boolean> {
  return passwordHasher.verify(plainSecret, storedHash ?? DUMMY_PASSWORD_HASH);
}
