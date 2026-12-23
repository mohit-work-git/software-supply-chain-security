import assert from "node:assert/strict";
import test from "node:test";
import {
  EmailNotificationService,
  type MailTransport,
} from "../../../src/adapters/email/email-notification-service.js";
import type { Env } from "../../../src/config/env.js";
import { EmailDeliveryError } from "../../../src/errors/app-error.js";

const smtpEnv = {
  smtpHost: "smtp.example.com",
  smtpPort: 587,
  smtpUser: "mailer",
  smtpPass: "secret",
  smtpFrom: "noreply@example.com",
} as Env;

const inviteMessage = {
  toEmail: "contributor@example.com",
  title: "Invite key for payments",
  body: "Use this invite key to join payments: abc123.",
};

test("logs the message and succeeds when SMTP is not configured", async () => {
  const service = new EmailNotificationService({ ...smtpEnv, smtpHost: "" });

  await service.send(inviteMessage);
});

test("logs the message and succeeds when SMTP delivery fails outside production", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  const service = new EmailNotificationService(smtpEnv, failingTransport());

  try {
    await service.send(inviteMessage);
  } finally {
    restoreNodeEnv(previousNodeEnv);
  }
});

test("throws when SMTP delivery fails in production", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  const service = new EmailNotificationService(smtpEnv, failingTransport());

  try {
    await assert.rejects(
      () => service.send(inviteMessage),
      (error: unknown) => error instanceof EmailDeliveryError,
    );
  } finally {
    restoreNodeEnv(previousNodeEnv);
  }
});

test("sends through the configured transport", async () => {
  const sent: string[] = [];
  const transport: MailTransport = {
    async sendMail(message) {
      sent.push(message.to);
    },
  };
  const service = new EmailNotificationService(smtpEnv, transport);

  await service.send(inviteMessage);

  assert.deepEqual(sent, [inviteMessage.toEmail]);
});

function failingTransport(): MailTransport {
  return {
    async sendMail() {
      throw new Error("Invalid login: 525 5.7.1 Unauthorized IP address");
    },
  };
}

function restoreNodeEnv(previousNodeEnv: string | undefined): void {
  if (previousNodeEnv === undefined) {
    delete process.env.NODE_ENV;
    return;
  }

  process.env.NODE_ENV = previousNodeEnv;
}
