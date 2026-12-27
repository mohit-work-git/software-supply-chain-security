import { Router } from "express";
import { NOTIFICATION_ROUTES } from "../../constants/index.js";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateQuery } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { NotificationController } from "./notification-controller.js";
import { notificationQuerySchema } from "./notification-service.js";

export type NotificationRouteDependencies = {
  tokenService: TokenService;
  users: UserRepository;
  controller: NotificationController;
};

export function createNotificationRouter(deps: NotificationRouteDependencies) {
  const router = Router();
  router.get(
    NOTIFICATION_ROUTES.ROOT,
    requireAuth(deps.tokenService, deps.users),
    validateQuery(notificationQuerySchema),
    asyncHandler(deps.controller.list),
  );
  return router;
}
