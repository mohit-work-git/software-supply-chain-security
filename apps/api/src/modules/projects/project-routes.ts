import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { validateBody, validateQuery } from "../../middleware/validate.js";
import {
  importProjectSchema,
  listFindingsQuerySchema,
} from "../dependencies/dependency-schemas.js";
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
  router.post(
    "/import",
    auth,
    validateBody(importProjectSchema),
    asyncHandler(controller.importManifest),
  );
  router.get("/:projectId", auth, asyncHandler(controller.get));
  router.delete("/:projectId", auth, asyncHandler(controller.delete));
  router.patch(
    "/:projectId",
    auth,
    validateBody(updateProjectSchema),
    asyncHandler(controller.rename),
  );
  router.post("/:projectId/archive", auth, asyncHandler(controller.archive));
  router.get(
    "/:projectId/dependencies",
    auth,
    asyncHandler(controller.listDependencies),
  );
  router.post("/:projectId/scans", auth, asyncHandler(controller.scan));
  router.get("/:projectId/scans", auth, asyncHandler(controller.listScans));
  router.get("/:projectId/audit-logs", auth, asyncHandler(controller.listAuditLogs));
  router.get(
    "/:projectId/findings",
    auth,
    validateQuery(listFindingsQuerySchema),
    asyncHandler(controller.listFindings),
  );

  return router;
}
