import type { ScanStatus } from "../../enums/scan-status.js";

export type ScanRunDto = {
  id: string;
  status: ScanStatus;
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
  queried: number;
  newFindings: number;
};
