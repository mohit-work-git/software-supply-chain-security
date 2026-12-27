import type { DependencyScope } from "../../enums/dependency-scope.js";
import type { FindingStatus } from "../../enums/finding-status.js";

export type ListFindingsQueryDto = {
  status?: FindingStatus;
  scope?: DependencyScope;
  packageName?: string;
  page?: number;
  limit?: number;
};

export type UpdateFindingRequestDto = {
  status: "OPEN" | "IGNORED" | "FIXED";
};

export type FindingExplanationDto = {
  description: string;
  impact: string;
  remediation: string;
  codeExample: string;
  model: string;
  generatedAt: string;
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
