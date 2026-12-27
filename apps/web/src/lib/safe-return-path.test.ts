import { describe, expect, it } from "vitest";
import { APP_ROUTES } from "@/app/config/routes";
import { readSafeReturnPath } from "./safe-return-path";

describe("readSafeReturnPath", () => {
  it("keeps an internal path", () => {
    expect(readSafeReturnPath("/account")).toBe("/account");
  });

  it("rejects an external redirect", () => {
    expect(readSafeReturnPath("https://evil.example")).toBe(APP_ROUTES.projects);
    expect(readSafeReturnPath("//evil.example")).toBe(APP_ROUTES.projects);
  });

  it.each([
    APP_ROUTES.login,
    APP_ROUTES.register,
    APP_ROUTES.forgotPassword,
    APP_ROUTES.resetPassword,
    APP_ROUTES.sessionExpired,
    `${APP_ROUTES.login}/?next=/account`,
    `/account/..${APP_ROUTES.login}`,
    APP_ROUTES.login.toUpperCase(),
  ])("rejects the authentication route %s", (path) => {
    expect(readSafeReturnPath(path)).toBe(APP_ROUTES.projects);
  });
});
