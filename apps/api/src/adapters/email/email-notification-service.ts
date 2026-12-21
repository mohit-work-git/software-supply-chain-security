import nodemailer from "nodemailer";
import type { Env } from "../../config/env.js";
import { logger } from "../../logger/logger.js";
import type {
  INotificationService,
  NotificationMessage,
} from "./notification-service.js";

export class EmailNotificationService implements INotificationService {
  constructor(private readonly env: Env) {}

  async send(message: NotificationMessage): Promise<void> {
    if (!this.env.smtpHost) {
      logger.info(
        { toEmail: message.toEmail, title: message.title },
        "SMTP is not configured; email notification logged only",
      );
      return;
    }

    const transporter = nodemailer.createTransport({
      host: this.env.smtpHost,
      port: this.env.smtpPort,
      auth:
        this.env.smtpUser && this.env.smtpPass
          ? { user: this.env.smtpUser, pass: this.env.smtpPass }
          : undefined,
    });

    await transporter.sendMail({
      from: this.env.smtpFrom || this.env.smtpUser,
      to: message.toEmail,
      subject: message.title,
      text: message.body,
    });
  }
}
