import { MAX_NAME_LENGTH, NAME_TOO_LONG } from "@sscs/shared";
import { z } from "zod";
import { postgresSafeString } from "../../http/string-schemas.js";
import { PROJECT_VALIDATION } from "./project-constants.js";

const projectNameSchema = postgresSafeString(
  z.string().trim().min(1, PROJECT_VALIDATION.NAME_REQUIRED).max(MAX_NAME_LENGTH, NAME_TOO_LONG),
);

const contributorPackagePermissionSchema = z.enum([
  "CANNOT_MODIFY",
  "APPROVAL_REQUIRED",
  "CAN_MODIFY",
]);

export const createProjectSchema = z.object({
  name: projectNameSchema,
  contributorPackagePermission: contributorPackagePermissionSchema,
});

export const updateProjectSchema = z.object({
  name: projectNameSchema,
});

export const inviteContributorSchema = z.object({
  email: z
    .string()
    .trim()
    .email(PROJECT_VALIDATION.EMAIL_INVALID)
    .transform((value) => value.toLowerCase()),
});

export const joinProjectSchema = z.object({
  inviteKey: z.string().trim().min(1, PROJECT_VALIDATION.INVITE_KEY_REQUIRED),
});
