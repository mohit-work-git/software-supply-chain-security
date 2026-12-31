import { found, missing, type Lookup } from "../../repositories/lookup.js";

export function readLockfileVersion(
  packageLock: Record<string, unknown> | undefined,
  packageName: string,
  installPath = `node_modules/${packageName}`,
): Lookup<string> {
  if (!packageLock) {
    return missing;
  }

  const packagesVersion = readVersionEntry(packageLock.packages, installPath);
  if (packagesVersion.found) {
    return packagesVersion;
  }

  return readVersionEntry(packageLock.dependencies, packageName);
}

function readVersionEntry(collection: unknown, key: string): Lookup<string> {
  if (!isRecord(collection)) {
    return missing;
  }
  const entry = collection[key];
  if (!isRecord(entry) || typeof entry.version !== "string") {
    return missing;
  }
  return found(entry.version);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
