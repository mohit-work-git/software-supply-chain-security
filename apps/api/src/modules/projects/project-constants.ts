export const PROJECT_VALIDATION = {
  NAME_REQUIRED: "Project name is required",
  EMAIL_INVALID: "Email is invalid",
  INVITE_KEY_REQUIRED: "Invite key is required",
} as const;

export const PROJECT_EMAIL = {
  inviteTitle: (projectName: string) => `Invite key for ${projectName}`,
  inviteBody: (projectName: string, inviteKey: string, expiresAt: string) =>
    `Use this invite key to join ${projectName}: ${inviteKey}. It expires at ${expiresAt}.`,
} as const;
