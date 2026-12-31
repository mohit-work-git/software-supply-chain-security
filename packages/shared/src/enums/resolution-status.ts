export const ResolutionStatus = {
  RESOLVED: "RESOLVED",
  UNRESOLVED: "UNRESOLVED",
} as const;

export type ResolutionStatus =
  (typeof ResolutionStatus)[keyof typeof ResolutionStatus];
