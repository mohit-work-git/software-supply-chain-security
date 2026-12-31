import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AUTH_EMAIL } from "../../../../src/modules/auth/auth-constants.js";

describe("AUTH_EMAIL", () => {
  it("keeps the OTP readable in the plain-text login message", () => {
    const body = AUTH_EMAIL.loginBody("123456");

    assert.match(body, /Your one-time code: 123456/);
    assert.match(body, /expires in 10 minutes/);
  });

  it("renders the OTP in the HTML login message", () => {
    const html = AUTH_EMAIL.loginHtml("123456");

    assert.match(html, /123456/);
    assert.match(html, /Supply Chain Security/);
    assert.doesNotMatch(html, /<script/i);
  });
});
