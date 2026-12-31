import type { DependencyScope } from "../../enums/dependency-scope.js";
import type { DependencySource } from "../../enums/dependency-source.js";
import type { ResolutionStatus } from "../../enums/resolution-status.js";

export type DependencyDto = {
  id: string;
  packageName: string;
  installPath: string;
  scope: DependencyScope;
  declaredRange: string;
  resolvedVersion: string | null;
  source: DependencySource | null;
  resolutionStatus: ResolutionStatus;
};
