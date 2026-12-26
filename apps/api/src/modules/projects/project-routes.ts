import { Router } from "express";
import { PROJECT_ROUTES } from "../../constants/index.js";
import type { TokenService } from "../../crypto/token-service.js";
import { projectIdParamsSchema, projectUserParamsSchema } from "../../http/id-schemas.js";
import { asyncHandler } from "../../http/async-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { paginationQuerySchema } from "../../http/pagination.js";
import { validateBody, validateParams, validateQuery } from "../../middleware/validate.js";
import type { UserRepository } from "../../repositories/user-repository.js";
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

export type ProjectRouteDependencies = {
  tokenService: TokenService;
  users: UserRepository;
  projectController: ProjectController;
};

export function createProjectRouter(deps: ProjectRouteDependencies) {
  const router = Router();
  const auth = requireAuth(deps.tokenService, deps.users);
  const controller = deps.projectController;
  const projectParams = validateParams(projectIdParamsSchema);
  const contributorParams = validateParams(projectUserParamsSchema);

  router.post(PROJECT_ROUTES.ROOT, auth, validateBody(createProjectSchema), asyncHandler(controller.create));
  router.get(PROJECT_ROUTES.ROOT, auth, validateQuery(paginationQuerySchema), asyncHandler(controller.list));
  router.post(PROJECT_ROUTES.IMPORT, auth, validateBody(importProjectSchema), asyncHandler(controller.importManifest));
  router.post(PROJECT_ROUTES.JOIN, auth, validateBody(joinProjectSchema), asyncHandler(controller.joinWithInviteKey));
  router.get(PROJECT_ROUTES.BY_ID, auth, projectParams, asyncHandler(controller.get));
  router.delete(PROJECT_ROUTES.BY_ID, auth, projectParams, asyncHandler(controller.delete));
  router.patch(
    PROJECT_ROUTES.BY_ID,
    auth,
    projectParams,
    validateBody(updateProjectSchema),
    asyncHandler(controller.rename),
  );
  router.get(
    PROJECT_ROUTES.CONTRIBUTORS,
    auth,
    projectParams,
    validateQuery(paginationQuerySchema),
    asyncHandler(controller.listContributors),
  );
  router.post(
    PROJECT_ROUTES.CONTRIBUTORS,
    auth,
    projectParams,
    validateBody(inviteContributorSchema),
    asyncHandler(controller.inviteContributor),
  );
  router.delete(
    PROJECT_ROUTES.CONTRIBUTOR_BY_ID,
    auth,
    contributorParams,
    asyncHandler(controller.removeContributor),
  );
  router.get(PROJECT_ROUTES.INVITE_KEY, auth, projectParams, asyncHandler(controller.getInviteKey));
  router.post(PROJECT_ROUTES.INVITE_KEY_ROTATE, auth, projectParams, asyncHandler(controller.rotateInviteKey));
  router.post(
    PROJECT_ROUTES.INVITES,
    auth,
    projectParams,
    validateBody(inviteContributorSchema),
    asyncHandler(controller.emailInviteKey),
  );
  router.put(
    PROJECT_ROUTES.MANIFEST,
    auth,
    projectParams,
    validateBody(updateManifestSchema),
    asyncHandler(controller.updateManifest),
  );
  router.post(PROJECT_ROUTES.ARCHIVE, auth, projectParams, asyncHandler(controller.archive));
  router.get(
    PROJECT_ROUTES.DEPENDENCIES,
    auth,
    projectParams,
    validateQuery(paginationQuerySchema),
    asyncHandler(controller.listDependencies),
  );
  router.post(PROJECT_ROUTES.SCANS, auth, projectParams, asyncHandler(controller.scan));
  router.get(
    PROJECT_ROUTES.SCANS,
    auth,
    projectParams,
    validateQuery(paginationQuerySchema),
    asyncHandler(controller.listScans),
  );
  router.get(
    PROJECT_ROUTES.AUDIT_LOGS,
    auth,
    projectParams,
    validateQuery(paginationQuerySchema),
    asyncHandler(controller.listAuditLogs),
  );
  router.get(
    PROJECT_ROUTES.FINDINGS,
    auth,
    projectParams,
    validateQuery(listFindingsQuerySchema),
    asyncHandler(controller.listFindings),
  );

  return router;
}
