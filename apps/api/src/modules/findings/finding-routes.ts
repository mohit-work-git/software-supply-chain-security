import { Router } from "express";
import { FINDING_ROUTES } from "../../constants/index.js";
import type { TokenService } from "../../crypto/token-service.js";
import { findingIdParamsSchema } from "../../http/id-schemas.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody, validateParams } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { updateFindingSchema } from "../dependencies/dependency-schemas.js";
import type { FindingController } from "./finding-controller.js";

export type FindingRouteDependencies = {
  tokenService: TokenService;
  users: UserRepository;
  controller: FindingController;
};

export function createFindingRouter(deps: FindingRouteDependencies) {
  const router = Router();
  const auth = requireAuth(deps.tokenService, deps.users);

  router.patch(
    FINDING_ROUTES.BY_ID,
    auth,
    validateParams(findingIdParamsSchema),
    validateBody(updateFindingSchema),
    asyncHandler(deps.controller.updateStatus),
  );

  return router;
}
