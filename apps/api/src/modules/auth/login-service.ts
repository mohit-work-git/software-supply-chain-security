import type { INotificationService } from "../../adapters/email/notification-service.js";
import {
  AUTH_MESSAGES,
  DUMMY_PASSWORD_HASH,
  ERROR_MESSAGES,
  MAX_OTP_ATTEMPTS,
} from "../../constants/index.js";
import { verifySecretOrDummy } from "../../crypto/dummy-verify.js";
import { createLoginOtp, loginOtpExpiry } from "../../crypto/login-otp.js";
import type { PasswordHasher } from "../../crypto/password-hasher.js";
import type { TokenService } from "../../crypto/token-service.js";
import { UnauthorizedError } from "../../errors/app-error.js";
import type { LoginOtpRepository } from "../../repositories/login-otp-repository.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { AUTH_EMAIL } from "./auth-constants.js";

export type LoginDependencies = {
  users: UserRepository;
  loginOtps: LoginOtpRepository;
  passwordHasher: PasswordHasher;
  tokenService: TokenService;
  emailNotificationService: INotificationService;
};

export class LoginService {
  constructor(private readonly deps: LoginDependencies) {}

  async login(email: string, password: string) {
    const userLookup = await this.deps.users.findByEmail(email);
    const passwordHash = userLookup.found
      ? userLookup.record.passwordHash
      : DUMMY_PASSWORD_HASH;
    const passwordMatches = await this.deps.passwordHasher.verify(password, passwordHash);
    if (!userLookup.found || !passwordMatches) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    const otp = createLoginOtp();
    await this.deps.loginOtps.replaceActive({
      userId: userLookup.record.id,
      purpose: "LOGIN",
      codeHash: await this.deps.passwordHasher.hash(otp),
      expiresAt: loginOtpExpiry(new Date()),
    });
    await this.deps.emailNotificationService.send({
      toEmail: userLookup.record.email,
      title: AUTH_EMAIL.LOGIN_TITLE,
      body: AUTH_EMAIL.loginBody(otp),
      html: AUTH_EMAIL.loginHtml(otp),
    });

    return { requiresOtp: true as const, message: AUTH_MESSAGES.OTP_SENT };
  }

  async verifyLoginOtp(email: string, otp: string) {
    const userLookup = await this.deps.users.findByEmail(email);
    if (!userLookup.found) {
      await verifySecretOrDummy(this.deps.passwordHasher, otp, undefined);
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
    }

    const storedOtp = await this.requireActiveOtp(userLookup.record.id, "LOGIN");
    await this.assertOtpMatches(storedOtp, otp);
    const consumed = await this.deps.loginOtps.consume(storedOtp.id, new Date());
    if (!consumed) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
    }

    return {
      token: this.deps.tokenService.sign(userLookup.record.id, userLookup.record.tokenVersion),
    };
  }

  async logout(userId: string) {
    await this.deps.users.incrementTokenVersion(userId);
  }

  private async requireActiveOtp(userId: string, purpose: "LOGIN" | "PASSWORD_RESET") {
    const otpLookup = await this.deps.loginOtps.findActiveByUserId(userId, purpose);
    if (!otpLookup.found) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
    }
    if (otpLookup.record.attemptCount >= MAX_OTP_ATTEMPTS) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
    }
    return otpLookup.record;
  }

  private async assertOtpMatches(
    storedOtp: { id: string; codeHash: string },
    otp: string,
  ) {
    const otpMatches = await this.deps.passwordHasher.verify(otp, storedOtp.codeHash);
    if (!otpMatches) {
      await this.deps.loginOtps.incrementAttempts(storedOtp.id);
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
    }
  }
}
