import type { RegisterChallengeResponseDto, LoginResponseDto } from "@sscs/shared";
import type { INotificationService } from "../../adapters/email/notification-service.js";
import { AUTH_MESSAGES, ERROR_MESSAGES, MAX_OTP_ATTEMPTS } from "../../constants/index.js";
import { verifySecretOrDummy } from "../../crypto/dummy-verify.js";
import { createLoginOtp, loginOtpExpiry } from "../../crypto/login-otp.js";
import type { PasswordHasher } from "../../crypto/password-hasher.js";
import type { TokenService } from "../../crypto/token-service.js";
import type { PrismaClient } from "../../db/prisma-client.js";
import { ConflictError, UnauthorizedError } from "../../errors/app-error.js";
import { createPrismaRepositories } from "../../repositories/create-prisma-repositories.js";
import type { PendingRegistrationRepository } from "../../repositories/pending-registration-repository.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { AUTH_EMAIL } from "./auth-constants.js";

export type RegistrationDependencies = {
  prisma: PrismaClient;
  users: UserRepository;
  pendingRegistrations: PendingRegistrationRepository;
  passwordHasher: PasswordHasher;
  tokenService: TokenService;
  emailNotificationService: INotificationService;
};

export class RegistrationService {
  constructor(private readonly deps: RegistrationDependencies) {}

  async register(
    name: string,
    email: string,
    password: string,
  ): Promise<RegisterChallengeResponseDto> {
    if (await this.emailAlreadyRegistered(email, password)) {
      return this.otpChallenge();
    }

    if (await this.pendingPasswordMismatch(email, password)) {
      return this.otpChallenge();
    }

    const otp = createLoginOtp();
    await this.deps.pendingRegistrations.replace({
      name,
      email,
      passwordHash: await this.deps.passwordHasher.hash(password),
      codeHash: await this.deps.passwordHasher.hash(otp),
      expiresAt: loginOtpExpiry(new Date()),
    });
    await this.sendRegistrationOtp(email, otp);
    return this.otpChallenge();
  }

  async verifyRegisterOtp(email: string, otp: string): Promise<LoginResponseDto> {
    const pendingLookup = await this.deps.pendingRegistrations.findByEmail(email);
    const pending = pendingLookup.found ? pendingLookup.record : undefined;
    const otpMatches = await verifySecretOrDummy(this.deps.passwordHasher, otp, pending?.codeHash);

    if (!pending || this.isOtpUnusable(pending) || !otpMatches) {
      if (pending && !otpMatches) {
        await this.deps.pendingRegistrations.incrementAttempts(pending.id);
      }
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
    }

    await this.rejectRegisteredEmail(email);
    const user = await this.createUserFromPending(pending, email);
    return { token: this.deps.tokenService.sign(user.id, user.tokenVersion) };
  }

  async resendRegisterOtp(email: string, password: string): Promise<RegisterChallengeResponseDto> {
    const existing = await this.deps.users.findByEmail(email);
    const pendingLookup = await this.deps.pendingRegistrations.findByEmail(email);
    const storedHash = pendingLookup.found
      ? pendingLookup.record.passwordHash
      : existing.found
        ? existing.record.passwordHash
        : undefined;
    const passwordMatches = await verifySecretOrDummy(this.deps.passwordHasher, password, storedHash);

    if (existing.found || !pendingLookup.found || !passwordMatches) {
      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    const otp = createLoginOtp();
    await this.deps.pendingRegistrations.replaceOtp(
      email,
      await this.deps.passwordHasher.hash(otp),
      loginOtpExpiry(new Date()),
    );
    await this.sendRegistrationOtp(email, otp);
    return this.otpChallenge();
  }

  private async emailAlreadyRegistered(email: string, password: string): Promise<boolean> {
    const existing = await this.deps.users.findByEmail(email);
    if (!existing.found) {
      return false;
    }

    await this.deps.passwordHasher.hash(password);
    await this.deps.emailNotificationService.send({
      toEmail: email,
      title: AUTH_EMAIL.ALREADY_REGISTERED_TITLE,
      body: AUTH_EMAIL.alreadyRegisteredBody,
    });
    return true;
  }

  private async pendingPasswordMismatch(email: string, password: string): Promise<boolean> {
    const pendingLookup = await this.deps.pendingRegistrations.findByEmail(email);
    if (!pendingLookup.found || pendingLookup.record.expiresAt <= new Date()) {
      return false;
    }

    const passwordMatches = await this.deps.passwordHasher.verify(
      password,
      pendingLookup.record.passwordHash,
    );
    return !passwordMatches;
  }

  private async createUserFromPending(
    pending: { name: string; email: string; passwordHash: string; codeHash: string },
    email: string,
  ) {
    return this.deps.prisma.$transaction(async (tx) => {
      const repos = createPrismaRepositories(tx);
      const consumed = await repos.pendingRegistrations.consumeMatching(
        email,
        pending.codeHash,
        new Date(),
        MAX_OTP_ATTEMPTS,
      );
      if (!consumed) {
        throw new UnauthorizedError(ERROR_MESSAGES.INVALID_OTP);
      }
      return repos.users.create({
        name: pending.name,
        email: pending.email,
        passwordHash: pending.passwordHash,
      });
    });
  }

  private async rejectRegisteredEmail(email: string) {
    const existing = await this.deps.users.findByEmail(email);
    if (existing.found) {
      throw new ConflictError(ERROR_MESSAGES.EMAIL_TAKEN);
    }
  }

  private isOtpUnusable(pending: { expiresAt: Date; attemptCount: number }) {
    return pending.expiresAt <= new Date() || pending.attemptCount >= MAX_OTP_ATTEMPTS;
  }

  private otpChallenge(): RegisterChallengeResponseDto {
    return { requiresOtp: true, message: AUTH_MESSAGES.OTP_SENT };
  }

  private async sendRegistrationOtp(email: string, otp: string) {
    await this.deps.emailNotificationService.send({
      toEmail: email,
      title: AUTH_EMAIL.REGISTER_TITLE,
      body: AUTH_EMAIL.registerBody(otp),
    });
  }
}
