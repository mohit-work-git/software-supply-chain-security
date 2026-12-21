export const MemberRole = {
  OWNER: "OWNER",
  CONTRIBUTOR: "CONTRIBUTOR",
} as const;

export type MemberRole = (typeof MemberRole)[keyof typeof MemberRole];
