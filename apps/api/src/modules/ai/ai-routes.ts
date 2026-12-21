import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { validateBody } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { aiQuerySchema } from "../dependencies/dependency-schemas.js";
import type { AiController } from "./ai-controller.js";

export function createAiRouter(
  tokenService: TokenService,
  users: UserRepository,
  controller: AiController,
) {
  const router = Router();

  router.post(
    "/query",
    requireAuth(tokenService, users),
    validateBody(aiQuerySchema),
    asyncHandler(controller.query),
  );

  return router;
}
