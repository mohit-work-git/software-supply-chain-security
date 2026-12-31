import { z } from "zod";
import {
  ContributorPackagePermission,
  DependencyScope,
  FindingStatus,
  MAX_NAME_LENGTH,
  NAME_TOO_LONG,
} from "@sscs/shared";
import { paginationQuerySchema } from "../../http/pagination.js";
import { postgresSafeString } from "../../http/string-schemas.js";
import { DEPENDENCY_VALIDATION } from "./dependency-constants.js";

const packageQuerySchema = postgresSafeString(z.string().trim().min(1)).optional();

export const importProjectSchema = z.object({
  name: postgresSafeString(
    z.string().trim().min(1, DEPENDENCY_VALIDATION.NAME_REQUIRED).max(MAX_NAME_LENGTH, NAME_TOO_LONG),
  ),
  packageJson: z.record(z.string(), z.unknown()),
  packageLock: z.record(z.string(), z.unknown()).optional(),
  contributorPackagePermission: z
    .enum([
      ContributorPackagePermission.CANNOT_MODIFY,
      ContributorPackagePermission.APPROVAL_REQUIRED,
      ContributorPackagePermission.CAN_MODIFY,
    ])
    .optional(),
});

export const updateManifestSchema = z.object({
  packageJson: z.record(z.string(), z.unknown()),
  packageLock: z.record(z.string(), z.unknown()).optional(),
});

export const listFindingsQuerySchema = paginationQuerySchema.extend({
  status: z
    .enum([
      FindingStatus.OPEN,
      FindingStatus.IGNORED,
      FindingStatus.FIXED,
      FindingStatus.RESOLVED,
    ])
    .optional(),
  scope: z.enum([DependencyScope.PROD, DependencyScope.DEV]).optional(),
  package: packageQuerySchema,
  packageName: packageQuerySchema,
});

export const updateFindingSchema = z.object({
  status: z.enum([FindingStatus.OPEN, FindingStatus.IGNORED, FindingStatus.FIXED]),
});
