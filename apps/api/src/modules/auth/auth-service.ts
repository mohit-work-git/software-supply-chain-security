import type { PasswordHasher } from "../../crypto/password-hasher.js";
import type { TokenService } from "../../crypto/token-service.js";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../../errors/app-error.js";
import type { UserRepository } from "../../repositories/user-repository.js";

const DEVELOPMENT_LOGIN_OTP = "000000";
const INVALID_OTP_MESSAGE = "Invalid or expired OTP";

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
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

    return {
      requiresOtp: true as const,
      message: "Enter the development OTP",
    };
  }

  async verifyLoginOtp(email: string, otp: string) {
    const userLookup = await this.users.findByEmail(email);

    if (!userLookup.found || otp !== DEVELOPMENT_LOGIN_OTP) {
      throw new UnauthorizedError(INVALID_OTP_MESSAGE);
    }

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
