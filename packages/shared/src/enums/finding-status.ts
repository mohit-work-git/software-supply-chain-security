export const FindingStatus = {
  OPEN: "OPEN",
  IGNORED: "IGNORED",
  FIXED: "FIXED",
  RESOLVED: "RESOLVED",
} as const;

export type FindingStatus = (typeof FindingStatus)[keyof typeof FindingStatus];
