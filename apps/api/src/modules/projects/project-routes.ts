import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { validateBody } from "../../middleware/validate.js";
import type { ProjectController } from "./project-controller.js";
import { createProjectSchema, updateProjectSchema } from "./project-schemas.js";

type ProjectRouteDependencies = {
  tokenService: TokenService;
  users: UserRepository;
  projectController: ProjectController;
};

export function createProjectRouter(deps: ProjectRouteDependencies) {
  const router = Router();
  const auth = requireAuth(deps.tokenService, deps.users);
  const controller = deps.projectController;

  router.post("/", auth, validateBody(createProjectSchema), asyncHandler(controller.create));
  router.get("/", auth, asyncHandler(controller.list));
  router.get("/:projectId", auth, asyncHandler(controller.get));
  router.delete("/:projectId", auth, asyncHandler(controller.delete));
  router.patch(
    "/:projectId",
    auth,
    validateBody(updateProjectSchema),
    asyncHandler(controller.rename),
  );
  router.post("/:projectId/archive", auth, asyncHandler(controller.archive));
  router.get("/:projectId/audit-logs", auth, asyncHandler(controller.listAuditLogs));

  return router;
}
