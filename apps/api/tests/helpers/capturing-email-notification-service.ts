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
    const message = [...this.messages]
      .reverse()
      .find(
        (candidate) =>
          candidate.toEmail === email && candidate.title === "Your login code",
      );

    const otp = message?.body.match(LOGIN_OTP_PATTERN)?.[1];
    if (!otp) {
      throw new Error(`No login OTP was emailed to ${email}`);
    }

    return otp;
  }
}
