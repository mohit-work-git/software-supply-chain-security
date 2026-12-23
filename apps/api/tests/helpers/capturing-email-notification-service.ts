import type {
  INotificationService,
  NotificationMessage,
} from "../../src/adapters/email/notification-service.js";

const LOGIN_OTP_PATTERN = /\b(\d{6})\b/;

export class CapturingEmailNotificationService implements INotificationService {
  readonly messages: NotificationMessage[] = [];

  async send(message: NotificationMessage): Promise<void> {
    this.messages.push(message);
  }

  lastLoginOtp(email: string): string {
    return this.lastOtp(email, "Your login code", "login");
  }

  lastRegisterOtp(email: string): string {
    return this.lastOtp(email, "Your registration code", "registration");
  }

  private lastOtp(email: string, title: string, kind: string): string {
    const message = [...this.messages]
      .reverse()
      .find((candidate) => candidate.toEmail === email && candidate.title === title);

    const otp = message?.body.match(LOGIN_OTP_PATTERN)?.[1];
    if (!otp) {
      throw new Error(`No ${kind} OTP was emailed to ${email}`);
    }

    return otp;
  }
}
