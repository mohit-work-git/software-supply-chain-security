import {
  ContributorPackagePermission,
  MAX_NAME_LENGTH,
  NAME_TOO_LONG,
} from "@sscs/shared";
import { z } from "zod";
import { APP_VALIDATION } from "@/app/config/strings";

export const projectNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, APP_VALIDATION.NAME_REQUIRED)
    .max(MAX_NAME_LENGTH, NAME_TOO_LONG),
});

export const createProjectSchema = projectNameSchema.extend({
  contributorPackagePermission: z.enum([
    ContributorPackagePermission.CANNOT_MODIFY,
    ContributorPackagePermission.APPROVAL_REQUIRED,
    ContributorPackagePermission.CAN_MODIFY,
  ]),
});

export const joinProjectSchema = z.object({
  inviteKey: z.string().trim().min(1, APP_VALIDATION.INVITE_KEY_REQUIRED),
});

export const inviteContributorSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, APP_VALIDATION.EMAIL_REQUIRED)
    .email(APP_VALIDATION.EMAIL_INVALID),
});

export type CreateProjectValues = z.infer<typeof createProjectSchema>;
export type JoinProjectValues = z.infer<typeof joinProjectSchema>;
export type InviteContributorValues = z.infer<typeof inviteContributorSchema>;
export type ProjectNameValues = z.infer<typeof projectNameSchema>;
