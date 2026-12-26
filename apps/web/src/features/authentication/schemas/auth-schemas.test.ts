import { describe, expect, it } from "vitest";
import {
  loginCredentialsSchema,
  registerSchema,
  resetPasswordSchema,
} from "./auth-schemas";

describe("auth schemas", () => {
  it("rejects a short registration password", () => {
    const result = registerSchema.safeParse({
      name: "Mohit",
      email: "owner@example.com",
      password: "short",
    });

    expect(result.success).toBe(false);
  });

  it("normalizes a login email", () => {
    const result = loginCredentialsSchema.parse({
      email: " Owner@Example.COM ",
      password: "Password123",
    });

    expect(result.email).toBe("owner@example.com");
  });

  it("requires matching passwords on reset", () => {
    const result = resetPasswordSchema.safeParse({
      email: "owner@example.com",
      otp: "123456",
      password: "Password123",
      confirmPassword: "Password124",
    });

    expect(result.success).toBe(false);
  });
});
