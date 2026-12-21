import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { ApprovalController } from "./approval-controller.js";

export function createApprovalRouter(
  tokenService: TokenService,
  users: UserRepository,
  controller: ApprovalController,
) {
  const router = Router();
  const auth = requireAuth(tokenService, users);

  router.post("/:approvalId/approve", auth, asyncHandler(controller.approve));
  router.post("/:approvalId/reject", auth, asyncHandler(controller.reject));

  return router;
}
