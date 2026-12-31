import type {
  INotificationService,
  NotificationMessage,
} from "../../src/adapters/email/notification-service.js";
import { AUTH_EMAIL } from "../../src/modules/auth/auth-constants.js";

const OTP_PATTERN = /\b(\d{6})\b/;

export class CapturingEmailNotificationService implements INotificationService {
  readonly messages: NotificationMessage[] = [];

  constructor(private readonly failTitles: string[] = []) {}

  async send(message: NotificationMessage): Promise<void> {
    this.messages.push(message);
    if (this.failTitles.includes(message.title)) {
      throw new Error(`forced email failure for ${message.title}`);
    }
  }

  lastLoginOtp(email: string): string {
    return this.lastOtp(email, AUTH_EMAIL.LOGIN_TITLE);
  }

  lastRegisterOtp(email: string): string {
    return this.lastOtp(email, AUTH_EMAIL.REGISTER_TITLE);
  }

  lastResetOtp(email: string): string {
    return this.lastOtp(email, AUTH_EMAIL.RESET_TITLE);
  }

  private lastOtp(email: string, title: string): string {
    const message = [...this.messages]
      .reverse()
      .find((candidate) => candidate.toEmail === email && candidate.title === title);
    const otp = message?.body.match(OTP_PATTERN)?.[1];
    if (!otp) {
      throw new Error(`No OTP titled ${title} was emailed to ${email}`);
    }
    return otp;
  }
}
