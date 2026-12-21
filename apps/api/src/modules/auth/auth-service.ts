import type { INotificationService } from "../../adapters/email/notification-service.js";
import {
  createLoginOtp,
  loginOtpExpiry,
  MAX_LOGIN_OTP_ATTEMPTS,
} from "../../crypto/login-otp.js";
import type { PasswordHasher } from "../../crypto/password-hasher.js";
import type { TokenService } from "../../crypto/token-service.js";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../../errors/app-error.js";
import type { LoginOtpRepository } from "../../repositories/login-otp-repository.js";
import type { ProjectRepository } from "../../repositories/project-repository.js";
import type { UserRepository } from "../../repositories/user-repository.js";

const INVALID_OTP_MESSAGE = "Invalid or expired OTP";

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly loginOtps: LoginOtpRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
    private readonly emailNotificationService: INotificationService,
    private readonly projects: ProjectRepository,
  ) {}

  async register(name: string, email: string, password: string) {
    const existing = await this.users.findByEmail(email);

    if (existing.found) {
      throw new ConflictError("Email is already registered");
    }

    const passwordHash = await this.passwordHasher.hash(password);
    await this.users.create({ name, email, passwordHash });

    return { message: "User registered successfully" };
  }

  async login(email: string, password: string) {
    const userLookup = await this.users.findByEmail(email);

    if (!userLookup.found) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const passwordMatches = await this.passwordHasher.verify(
      password,
      userLookup.record.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const otp = createLoginOtp();
    const now = new Date();
    await this.loginOtps.replaceActive({
      userId: userLookup.record.id,
      purpose: "LOGIN",
      codeHash: await this.passwordHasher.hash(otp),
      expiresAt: loginOtpExpiry(now),
    });

    await this.emailNotificationService.send({
      toEmail: userLookup.record.email,
      title: "Your login code",
      body: `Your login code is ${otp}. It expires in 10 minutes.`,
    });

    return {
      requiresOtp: true as const,
      message: "Enter the OTP sent to your email",
    };
  }

  async verifyLoginOtp(email: string, otp: string) {
    const userLookup = await this.users.findByEmail(email);

    if (!userLookup.found) {
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    const otpLookup = await this.loginOtps.findActiveByUserId(
      userLookup.record.id,
      "LOGIN",
    );

    if (!otpLookup.found) {
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    const storedOtp = otpLookup.record;
    if (storedOtp.attemptCount >= MAX_LOGIN_OTP_ATTEMPTS) {
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    const otpMatches = await this.passwordHasher.verify(otp, storedOtp.codeHash);
    if (!otpMatches) {
      await this.loginOtps.incrementAttempts(storedOtp.id);
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    await this.loginOtps.consume(storedOtp.id, new Date());
    return {
      token: this.tokenService.sign(
        userLookup.record.id,
        userLookup.record.tokenVersion,
      ),
    };
  }

  async logout(userId: string) {
    await this.users.incrementTokenVersion(userId);
  }

  async requestPasswordReset(email: string) {
    const userLookup = await this.users.findByEmail(email);

    if (userLookup.found) {
      const otp = createLoginOtp();
      await this.loginOtps.replaceActive({
        userId: userLookup.record.id,
        purpose: "PASSWORD_RESET",
        codeHash: await this.passwordHasher.hash(otp),
        expiresAt: loginOtpExpiry(new Date()),
      });
      await this.emailNotificationService.send({
        toEmail: userLookup.record.email,
        title: "Your password reset code",
        body: `Your password reset code is ${otp}. It expires in 10 minutes.`,
      });
    }

    return { message: "If that account exists, a reset code was sent" };
  }

  async resetPassword(email: string, otp: string, password: string) {
    const userLookup = await this.users.findByEmail(email);

    if (!userLookup.found) {
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    const otpLookup = await this.loginOtps.findActiveByUserId(
      userLookup.record.id,
      "PASSWORD_RESET",
    );

    if (!otpLookup.found) {
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    const storedOtp = otpLookup.record;
    if (storedOtp.attemptCount >= MAX_LOGIN_OTP_ATTEMPTS) {
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    const otpMatches = await this.passwordHasher.verify(otp, storedOtp.codeHash);
    if (!otpMatches) {
      await this.loginOtps.incrementAttempts(storedOtp.id);
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

    await this.loginOtps.consume(storedOtp.id, new Date());
    await this.users.updatePassword(
      userLookup.record.id,
      await this.passwordHasher.hash(password),
    );

    return { message: "Password updated" };
  }

  async deleteAccount(userId: string) {
    const userLookup = await this.users.findById(userId);

    if (!userLookup.found) {
      throw new NotFoundError("User not found");
    }

    await this.projects.deleteOwnedBy(userId);
    await this.users.delete(userId);
  }

  async getProfile(userId: string) {
    const userLookup = await this.users.findById(userId);

    if (!userLookup.found) {
      throw new NotFoundError("User not found");
    }

    const user = userLookup.record;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
