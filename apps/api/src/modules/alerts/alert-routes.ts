import { Router } from "express";
import { ALERT_ROUTES } from "../../constants/index.js";
import type { TokenService } from "../../crypto/token-service.js";
import { alertIdParamsSchema } from "../../http/id-schemas.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { paginationQuerySchema } from "../../http/pagination.js";
import { validateParams, validateQuery } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import type { AlertController } from "./alert-controller.js";

export type AlertRouteDependencies = {
  tokenService: TokenService;
  users: UserRepository;
  controller: AlertController;
};

export function createAlertRouter(deps: AlertRouteDependencies) {
  const router = Router();
  const auth = requireAuth(deps.tokenService, deps.users);

  router.get(
    ALERT_ROUTES.ROOT,
    auth,
    validateQuery(paginationQuerySchema),
    asyncHandler(deps.controller.list),
  );
  router.post(
    ALERT_ROUTES.MARK_READ,
    auth,
    validateParams(alertIdParamsSchema),
    asyncHandler(deps.controller.markRead),
  );

  return router;
}
