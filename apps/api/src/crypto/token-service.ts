import jwt from "jsonwebtoken";
import { ERROR_MESSAGES, JWT_ALGORITHM } from "../constants/index.js";
import { UnauthorizedError } from "../errors/app-error.js";

type TokenPayload = {
  sub: string;
  tokenVersion: number;
};

export type VerifiedToken = {
  userId: string;
  tokenVersion: number;
};

export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(userId: string, tokenVersion: number): string {
    return jwt.sign({ sub: userId, tokenVersion }, this.secret, {
      algorithm: JWT_ALGORITHM,
      expiresIn: this.expiresIn,
    } as jwt.SignOptions);
  }

  verify(token: string): VerifiedToken {
    try {
      const payload = jwt.verify(token, this.secret, {
        algorithms: [JWT_ALGORITHM],
      }) as TokenPayload;

      if (!payload.sub || typeof payload.tokenVersion !== "number") {
        throw new UnauthorizedError(ERROR_MESSAGES.INVALID_TOKEN);
      }

      return { userId: payload.sub, tokenVersion: payload.tokenVersion };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }

      throw new UnauthorizedError(ERROR_MESSAGES.INVALID_TOKEN);
    }
  }
}
