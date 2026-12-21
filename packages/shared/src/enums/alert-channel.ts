export const AlertChannel = {
  IN_APP: "IN_APP",
  EMAIL: "EMAIL",
} as const;

export type AlertChannel = (typeof AlertChannel)[keyof typeof AlertChannel];
