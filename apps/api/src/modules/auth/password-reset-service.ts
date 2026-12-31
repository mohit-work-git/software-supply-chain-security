import type { PrismaClient } from "../../db/prisma-client.js";
import type { INotificationService } from "../../adapters/email/notification-service.js";
import { AUTH_MESSAGES, ERROR_MESSAGES, LOG_MESSAGES, MAX_OTP_ATTEMPTS } from "../../constants/index.js";
import { verifySecretOrDummy } from "../../crypto/dummy-verify.js";
import { createLoginOtp, loginOtpExpiry } from "../../crypto/login-otp.js";
import { logger } from "../../logger/logger.js";
import type { PasswordHasher } from "../../crypto/password-hasher.js";
import { UnauthorizedError } from "../../errors/app-error.js";
import { createPrismaRepositories } from "../../repositories/create-prisma-repositories.js";
import type { LoginOtpRepository } from "../../repositories/login-otp-repository.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { AUTH_EMAIL } from "./auth-constants.js";

export type PasswordResetDependencies = {
  prisma: PrismaClient;
  users: UserRepository;
  loginOtps: LoginOtpRepository;
  passwordHasher: PasswordHasher;
  emailNotificationService: INotificationService;
};

export class PasswordResetService {
  constructor(private readonly deps: PasswordResetDependencies) {}

  async requestPasswordReset(email: string) {
    const userLookup = await this.deps.users.findByEmail(email);

    if (userLookup.found) {
      await this.sendResetCode(userLookup.record.id, userLookup.record.email);
    } else {
      await this.deps.passwordHasher.hash(createLoginOtp());
    }

    return { message: AUTH_MESSAGES.RESET_CODE_SENT };
  }

  async resetPassword(email: string, otp: string, password: string) {
    const userLookup = await this.deps.users.findByEmail(email);
    const otpLookup = userLookup.found
      ? await this.deps.loginOtps.findActiveByUserId(userLookup.record.id, "PASSWORD_RESET")
      : { found: false as const };
    const storedOtp = otpLookup.found ? otpLookup.record : undefined;
    const otpMatches = await verifySecretOrDummy(this.deps.passwordHasher, otp, storedOtp?.codeHash);

    if (
      !userLookup.found ||
      !storedOtp ||
      storedOtp.attemptCount >= MAX_OTP_ATTEMPTS ||
      !otpMatches
    ) {
      if (storedOtp && !otpMatches) {
        await this.deps.loginOtps.incrementAttempts(storedOtp.id);
      }
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
    }

    const passwordHash = await this.deps.passwordHasher.hash(password);
    await this.deps.prisma.$transaction(async (tx) => {
      const repos = createPrismaRepositories(tx);
      const consumedAt = new Date();
      const consumed = await repos.loginOtps.consume(storedOtp.id, consumedAt);
      if (!consumed) {
        throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
      }
      await repos.loginOtps.consumeAllActive(userLookup.record.id, consumedAt);
      await repos.users.updatePassword(userLookup.record.id, passwordHash);
    });

    return { message: AUTH_MESSAGES.PASSWORD_UPDATED };
  }

  private async sendResetCode(userId: string, email: string) {
    const otp = createLoginOtp();
    await this.deps.loginOtps.replaceActive({
      userId,
      purpose: "PASSWORD_RESET",
      codeHash: await this.deps.passwordHasher.hash(otp),
      expiresAt: loginOtpExpiry(new Date()),
    });

    try {
      await this.deps.emailNotificationService.send({
        toEmail: email,
        title: AUTH_EMAIL.RESET_TITLE,
        body: AUTH_EMAIL.resetBody(otp),
        html: AUTH_EMAIL.resetHtml(otp),
      });
    } catch (error) {
      logger.error({ err: error, userId }, LOG_MESSAGES.RESET_EMAIL_FAILED);
    }
  }
}
