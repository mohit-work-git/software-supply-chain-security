import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { NotificationController } from "./notification-controller.js";

export function createNotificationRouter(
  tokenService: TokenService,
  users: UserRepository,
  controller: NotificationController,
) {
  const router = Router();

  router.get("/", requireAuth(tokenService, users), asyncHandler(controller.list));

  return router;
}
