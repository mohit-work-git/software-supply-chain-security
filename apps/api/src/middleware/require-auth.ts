import type { NextFunction, Request, Response } from "express";
import { BEARER_PREFIX, HTTP_HEADERS } from "../constants/index.js";
import { ERROR_MESSAGES } from "../constants/messages.js";
import type { TokenService } from "../crypto/token-service.js";
import { UnauthorizedError } from "../errors/app-error.js";
import type { UserRepository } from "../repositories/user-repository.js";

export type AuthenticatedRequest = Request & { userId: string };

export function requireAuth(tokenService: TokenService, users: UserRepository) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    void authenticateRequest(request, tokenService, users)
      .then(() => next())
      .catch(next);
  };
}

async function authenticateRequest(
  request: Request,
  tokenService: TokenService,
  users: UserRepository,
): Promise<void> {
  const header = request.header(HTTP_HEADERS.AUTHORIZATION);

  if (!header?.startsWith(BEARER_PREFIX)) {
    throw new UnauthorizedError();
  }

  const token = header.slice(BEARER_PREFIX.length).trim();
  const verified = tokenService.verify(token);
  const userLookup = await users.findById(verified.userId);

  if (!userLookup.found || userLookup.record.tokenVersion !== verified.tokenVersion) {
    throw new UnauthorizedError(ERROR_MESSAGES.INVALID_TOKEN);
  }

  (request as AuthenticatedRequest).userId = verified.userId;
}

export function readUserId(request: Request): string {
  const userId = (request as AuthenticatedRequest).userId;
  if (!userId) {
    throw new UnauthorizedError();
  }
  return userId;
}
