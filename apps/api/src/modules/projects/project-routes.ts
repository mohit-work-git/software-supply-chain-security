import { Router } from "express";
import type { TokenService } from "../../crypto/token-service.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import type { UserRepository } from "../../repositories/user-repository.js";
import { validateBody, validateQuery } from "../../middleware/validate.js";
import {
  importProjectSchema,
  listFindingsQuerySchema,
  updateManifestSchema,
} from "../dependencies/dependency-schemas.js";
import type { ProjectController } from "./project-controller.js";
import {
  createProjectSchema,
  inviteContributorSchema,
  joinProjectSchema,
  updateProjectSchema,
} from "./project-schemas.js";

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
  router.post(
    "/join",
    auth,
    validateBody(joinProjectSchema),
    asyncHandler(controller.joinWithInviteKey),
  );
  router.get("/:projectId", auth, asyncHandler(controller.get));
  router.delete("/:projectId", auth, asyncHandler(controller.delete));
  router.patch(
    "/:projectId",
    auth,
    validateBody(updateProjectSchema),
    asyncHandler(controller.rename),
  );
  router.get(
    "/:projectId/contributors",
    auth,
    asyncHandler(controller.listContributors),
  );
  router.post(
    "/:projectId/contributors",
    auth,
    validateBody(inviteContributorSchema),
    asyncHandler(controller.inviteContributor),
  );
  router.delete(
    "/:projectId/contributors/:userId",
    auth,
    asyncHandler(controller.removeContributor),
  );
  router.get(
    "/:projectId/invite-key",
    auth,
    asyncHandler(controller.getInviteKey),
  );
  router.post(
    "/:projectId/invite-key/rotate",
    auth,
    asyncHandler(controller.rotateInviteKey),
  );
  router.post(
    "/:projectId/invites",
    auth,
    validateBody(inviteContributorSchema),
    asyncHandler(controller.emailInviteKey),
  );
  router.put(
    "/:projectId/manifest",
    auth,
    validateBody(updateManifestSchema),
    asyncHandler(controller.updateManifest),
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
