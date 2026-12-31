import type { NextFunction, Request, Response } from "express";
import {
  AUTH_RATE_LIMIT_MAX,
  AUTH_RATE_LIMIT_SWEEP_THRESHOLD,
  AUTH_RATE_LIMIT_WINDOW_MS,
} from "../constants/index.js";
import { RateLimitError } from "../errors/app-error.js";

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

export interface RateLimiter {
  consume(key: string): void;
}

export function createRateLimiter(
  windowMs = AUTH_RATE_LIMIT_WINDOW_MS,
  maxRequests = AUTH_RATE_LIMIT_MAX,
) {
  const limiter = createMemoryRateLimiter(windowMs, maxRequests);

  return (request: Request, _response: Response, next: NextFunction): void => {
    const key = request.ip ?? request.socket.remoteAddress ?? "unknown";
    try {
      limiter.consume(key);
    } catch (error) {
      next(error);
      return;
    }
    next();
  };
}

export function createMemoryRateLimiter(windowMs: number, maxRequests: number): RateLimiter {
  const hits = new Map<string, RateLimitEntry>();

  return {
    consume(key: string): void {
      const now = Date.now();
      if (hits.size >= AUTH_RATE_LIMIT_SWEEP_THRESHOLD) {
        sweepExpired(hits, now);
      }
      const current = hits.get(key);

      if (!current || current.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return;
      }

      if (current.count >= maxRequests) {
        throw new RateLimitError();
      }

      current.count += 1;
    },
  };
}

function sweepExpired(hits: Map<string, RateLimitEntry>, now: number): void {
  for (const [key, entry] of hits) {
    if (entry.resetAt <= now) {
      hits.delete(key);
    }
  }
}
