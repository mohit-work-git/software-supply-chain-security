import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { updateFindingSchema } from "../dependencies/dependency-schemas.js";
import type { FindingController } from "./finding-controller.js";

export function createFindingRouter(
  tokenService: TokenService,
  users: UserRepository,
  controller: FindingController,
) {
  const router = Router();
  const auth = requireAuth(tokenService, users);

  router.patch(
    "/:findingId",
    auth,
    validateBody(updateFindingSchema),
    asyncHandler(controller.updateStatus),
  );

  router.get(
    "/:findingId/explanation",
    auth,
    asyncHandler(controller.explain),
  );

  return router;
}
