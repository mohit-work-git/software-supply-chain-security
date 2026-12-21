import { z } from "zod";

export const importProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),
  packageJson: z.record(z.string(), z.unknown()),
  packageLock: z.record(z.string(), z.unknown()).optional(),
  contributorPackagePermission: z
    .enum(["CANNOT_MODIFY", "APPROVAL_REQUIRED", "CAN_MODIFY"])
    .optional(),
});

export const updateManifestSchema = z.object({
  packageJson: z.record(z.string(), z.unknown()),
  packageLock: z.record(z.string(), z.unknown()).optional(),
});

export const listFindingsQuerySchema = z.object({
  status: z.enum(["OPEN", "IGNORED", "FIXED", "RESOLVED"]).optional(),
  scope: z.enum(["PROD", "DEV"]).optional(),
  package: z.string().trim().min(1).optional(),
  packageName: z.string().trim().min(1).optional(),
});

export const updateFindingSchema = z.object({
  status: z.enum(["IGNORED", "FIXED"]),
});

export const aiQuerySchema = z.object({
  question: z.string().trim().min(1, "Question is required"),
});
