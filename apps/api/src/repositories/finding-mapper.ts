import type { Prisma } from "../db/prisma-client.js";
import type { FindingDetails } from "./records.js";

export function toFindingDetails(finding: {
  id: string;
  status: FindingDetails["status"];
  firstSeen: Date;
  lastSeen: Date;
  dependency: {
    id: string;
    projectId: string;
    packageName: string;
    scope: FindingDetails["dependency"]["scope"];
    resolvedVersion: string | null;
  };
  advisory: {
    osvId: string;
    summary: string;
    aliases: Prisma.JsonValue;
    severity: string | null;
    fixedVersion: string | null;
  };
}): FindingDetails {
  return {
    id: finding.id,
    status: finding.status,
    firstSeen: finding.firstSeen,
    lastSeen: finding.lastSeen,
    dependency: {
      id: finding.dependency.id,
      projectId: finding.dependency.projectId,
      packageName: finding.dependency.packageName,
      scope: finding.dependency.scope,
      resolvedVersion: finding.dependency.resolvedVersion,
    },
    advisory: {
      osvId: finding.advisory.osvId,
      summary: finding.advisory.summary,
      aliases: readAliases(finding.advisory.aliases),
      severity: finding.advisory.severity,
      fixedVersion: finding.advisory.fixedVersion,
    },
  };
}

function readAliases(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((alias): alias is string => typeof alias === "string");
}
