export const AlertChannel = {
  IN_APP: "IN_APP",
} as const;

export type AlertChannel = (typeof AlertChannel)[keyof typeof AlertChannel];
