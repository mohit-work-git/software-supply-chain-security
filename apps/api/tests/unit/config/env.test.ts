import assert from "node:assert/strict";
import test from "node:test";
import { fillBlankEnvFromFileValues } from "../../../src/config/env.js";

test("blank process values are replaced with .env values", () => {
  const current = {
    SMTP_HOST: "",
    SMTP_FROM: "already-set@example.com",
  };

  fillBlankEnvFromFileValues(current, {
    SMTP_HOST: "smtp-relay.brevo.com",
    SMTP_FROM: "from-file@example.com",
  });

  assert.equal(current.SMTP_HOST, "smtp-relay.brevo.com");
  assert.equal(current.SMTP_FROM, "already-set@example.com");
});
