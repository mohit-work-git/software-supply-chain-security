import nodemailer from "nodemailer";
import type { Env } from "../../config/env.js";
import { EmailDeliveryError } from "../../errors/app-error.js";
import { logger } from "../../logger/logger.js";
import type {
  INotificationService,
  NotificationMessage,
} from "./notification-service.js";

export type OutboundEmail = {
  from: string;
  to: string;
  subject: string;
  text: string;
};

export type MailTransport = {
  sendMail(message: OutboundEmail): Promise<unknown>;
};

export class EmailNotificationService implements INotificationService {
  constructor(
    private readonly env: Env,
    private readonly mailTransport?: MailTransport,
  ) {}

  async send(message: NotificationMessage): Promise<void> {
    if (!this.env.smtpHost) {
      this.logUndelivered(message, "SMTP is not configured; email notification logged only");
      return;
    }

    try {
      await this.deliver(message);
    } catch (error) {
      this.handleSmtpFailure(message, error);
    }
  }

  private async deliver(message: NotificationMessage): Promise<void> {
    const transport = this.mailTransport ?? this.createSmtpTransport();
    await transport.sendMail({
      from: this.env.smtpFrom || this.env.smtpUser,
      to: message.toEmail,
      subject: message.title,
      text: message.body,
    });
  }

  private createSmtpTransport(): MailTransport {
    return nodemailer.createTransport({
      host: this.env.smtpHost,
      port: this.env.smtpPort,
      auth:
        this.env.smtpUser && this.env.smtpPass
          ? { user: this.env.smtpUser, pass: this.env.smtpPass }
          : undefined,
    });
  }

  private handleSmtpFailure(message: NotificationMessage, error: unknown): void {
    logger.error(
      { err: error, toEmail: message.toEmail, title: message.title },
      "SMTP delivery failed",
    );

    if (process.env.NODE_ENV === "production") {
      throw new EmailDeliveryError();
    }

    // Local SMTP is often blocked by the provider; keep invite and OTP flows usable from logs.
    this.logUndelivered(message, "SMTP delivery failed; email notification logged only");
  }

  private logUndelivered(message: NotificationMessage, reason: string): void {
    logger.info(this.undeliveredLogFields(message), reason);
  }

  private undeliveredLogFields(message: NotificationMessage) {
    if (process.env.NODE_ENV === "production") {
      return { toEmail: message.toEmail, title: message.title };
    }

    return {
      toEmail: message.toEmail,
      title: message.title,
      body: message.body,
    };
  }
}
