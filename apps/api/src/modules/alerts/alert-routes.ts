import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { AlertController } from "./alert-controller.js";

export function createAlertRouter(
  tokenService: TokenService,
  users: UserRepository,
  controller: AlertController,
) {
  const router = Router();
  const auth = requireAuth(tokenService, users);

  router.get("/", auth, asyncHandler(controller.list));
  router.post("/:alertId/read", auth, asyncHandler(controller.markRead));

  return router;
}
