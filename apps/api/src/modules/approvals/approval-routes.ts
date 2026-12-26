import { Router } from "express";
import { APPROVAL_ROUTES } from "../../constants/index.js";
import type { TokenService } from "../../crypto/token-service.js";
import { approvalIdParamsSchema } from "../../http/id-schemas.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateParams } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { ApprovalController } from "./approval-controller.js";

export type ApprovalRouteDependencies = {
  tokenService: TokenService;
  users: UserRepository;
  controller: ApprovalController;
};

export function createApprovalRouter(deps: ApprovalRouteDependencies) {
  const router = Router();
  const auth = requireAuth(deps.tokenService, deps.users);

  router.post(
    APPROVAL_ROUTES.APPROVE,
    auth,
    validateParams(approvalIdParamsSchema),
    asyncHandler(deps.controller.approve),
  );
  router.post(
    APPROVAL_ROUTES.REJECT,
    auth,
    validateParams(approvalIdParamsSchema),
    asyncHandler(deps.controller.reject),
  );

  return router;
}
