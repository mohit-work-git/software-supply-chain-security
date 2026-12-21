import { z } from "zod";

const contributorPackagePermissionSchema = z.enum([
  "CANNOT_MODIFY",
  "APPROVAL_REQUIRED",
  "CAN_MODIFY",
]);

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),
  contributorPackagePermission: contributorPackagePermissionSchema,
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),
});

export const inviteContributorSchema = z.object({
  email: z.string().trim().email("Email is invalid").transform((value) => value.toLowerCase()),
});

export const joinProjectSchema = z.object({
  inviteKey: z.string().trim().min(1, "Invite key is required"),
});
