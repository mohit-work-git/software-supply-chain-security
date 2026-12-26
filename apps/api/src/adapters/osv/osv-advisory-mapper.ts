import { ERROR_MESSAGES } from "../../constants/index.js";
import { found, missing, type Lookup } from "../../repositories/lookup.js";
import type { AdvisoryRecord } from "./vulnerability-source.js";

export const NPM_ECOSYSTEM = "npm";

export function mapOsvAdvisory(payload: Record<string, unknown>): AdvisoryRecord {
  const osvId = typeof payload.id === "string" ? payload.id : "";
  if (!osvId) {
    throw new Error(ERROR_MESSAGES.OSV_ADVISORY_MISSING_ID);
  }

  return {
    osvId,
    summary: typeof payload.summary === "string" ? payload.summary : "",
    aliases: readStringArray(payload.aliases),
    severity: readSeverity(payload),
    fixedVersion: readFixedVersion(payload),
    rawPayload: payload,
  };
}

function readSeverity(payload: Record<string, unknown>): Lookup<string> {
  const databaseSpecific = payload.database_specific;
  if (isRecord(databaseSpecific) && typeof databaseSpecific.severity === "string") {
    return found(databaseSpecific.severity);
  }
  if (!Array.isArray(payload.severity) || payload.severity.length === 0) {
    return missing;
  }
  const first = payload.severity[0];
  if (isRecord(first) && typeof first.score === "string") {
    return found(first.score);
  }
  return missing;
}

function readFixedVersion(payload: Record<string, unknown>): Lookup<string> {
  if (!Array.isArray(payload.affected)) {
    return missing;
  }
  for (const affected of payload.affected) {
    if (!isRecord(affected) || !isNpmPackage(affected.package)) {
      continue;
    }
    const fixed = readFixedFromRanges(affected.ranges);
    if (fixed.found) {
      return fixed;
    }
  }
  return missing;
}

function readFixedFromRanges(ranges: unknown): Lookup<string> {
  if (!Array.isArray(ranges)) {
    return missing;
  }
  for (const range of ranges) {
    if (!isRecord(range) || !Array.isArray(range.events)) {
      continue;
    }
    for (const event of range.events) {
      if (isRecord(event) && typeof event.fixed === "string") {
        return found(event.fixed);
      }
    }
  }
  return missing;
}

function isNpmPackage(value: unknown): boolean {
  return isRecord(value) && value.ecosystem === NPM_ECOSYSTEM;
}

function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
