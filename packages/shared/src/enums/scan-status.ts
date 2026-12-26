export const ScanStatus = {
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
} as const;

export type ScanStatus = (typeof ScanStatus)[keyof typeof ScanStatus];
