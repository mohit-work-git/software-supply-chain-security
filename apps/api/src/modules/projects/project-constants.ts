import {
  emailText,
  footerParagraphHtml,
  highlightedValueHtml,
  mutedParagraphHtml,
  wrapEmailHtml,
} from "../../adapters/email/email-layout.js";

export const PROJECT_VALIDATION = {
  NAME_REQUIRED: "Project name is required",
  EMAIL_INVALID: "Email is invalid",
  INVITE_KEY_REQUIRED: "Invite key is required",
} as const;

function inviteHeading(projectName: string): string {
  return `You're invited to join ${projectName}`;
}

function formatInviteExpiry(expiresAt: string): string {
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) {
    return expiresAt;
  }
  return date.toUTCString();
}

export const PROJECT_EMAIL = {
  inviteTitle: inviteHeading,
  inviteBody: (projectName: string, inviteKey: string, expiresAt: string) =>
    emailText(inviteHeading(projectName), [
      `The project owner invited you to collaborate on ${projectName}.`,
      "",
      `Invite key: ${inviteKey}`,
      `This invite expires on ${formatInviteExpiry(expiresAt)}.`,
      "",
      "Sign in to Supply Chain Security and join the project with this key.",
      "If you were not expecting this invite, you can ignore this email.",
    ]),
  inviteHtml: (projectName: string, inviteKey: string, expiresAt: string) =>
    wrapEmailHtml(
      inviteHeading(projectName),
      `${mutedParagraphHtml(`The project owner invited you to collaborate on ${projectName}.`)}
          ${highlightedValueHtml(inviteKey)}
          ${mutedParagraphHtml(`This invite expires on ${formatInviteExpiry(expiresAt)}.`)}
          ${footerParagraphHtml("Sign in to Supply Chain Security and join the project with this key. If you were not expecting this invite, you can ignore this email.")}`,
    ),
} as const;
