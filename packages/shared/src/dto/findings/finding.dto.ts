import type { DependencyScope } from "../../enums/dependency-scope.js";
import type { FindingStatus } from "../../enums/finding-status.js";

export type ListFindingsQueryDto = {
  status?: FindingStatus;
  scope?: DependencyScope;
  packageName?: string;
};

export type UpdateFindingRequestDto = {
  status: "IGNORED" | "FIXED";
};

export type FindingDto = {
  id: string;
  dependencyId: string;
  packageName: string;
  scope: DependencyScope;
  installedVersion: string;
  osvId: string;
  summary: string;
  aliases: string[];
  severity: string | null;
  fixedVersion: string | null;
  status: FindingStatus;
  firstSeen: string;
  lastSeen: string;
};

export type FindingExplanationDto = {
  findingId: string;
  explanation: string;
};
