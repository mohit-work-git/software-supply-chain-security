import { DependencyScope } from "@sscs/shared";
import { ERROR_MESSAGES, MAX_MANIFEST_DEPENDENCIES } from "../../constants/index.js";
import { ValidationError } from "../../errors/app-error.js";
import { parseManifest, type ParsedDependency } from "./manifest-parser.js";
import { assertValidPackageName } from "./npm-package-name.js";

const NODE_MODULES_SEGMENT = "node_modules/";
const TRANSITIVE_DECLARED_RANGE = "*";

export type LockfilePackage = {
  installPath: string;
  packageName: string;
  version: string | null;
  isDev: boolean;
};

export function readValidatedManifest(
  packageJson: Record<string, unknown>,
  packageLock?: Record<string, unknown>,
): ParsedDependency[] {
  const parsed = collectManifestDependencies(parseManifest(packageJson), packageLock);
  if (parsed.length > MAX_MANIFEST_DEPENDENCIES) {
    throw new ValidationError(ERROR_MESSAGES.MANIFEST_TOO_LARGE);
  }
  for (const dependency of parsed) {
    assertValidPackageName(dependency.packageName);
  }
  return parsed;
}

export function collectManifestDependencies(
  directs: ParsedDependency[],
  packageLock?: Record<string, unknown>,
): ParsedDependency[] {
  const lockfilePackages = listLockfilePackages(packageLock);
  if (lockfilePackages.length === 0) {
    return directs;
  }

  const usedDirectNames = new Set<string>();
  const collected = lockfilePackages.map((lockfilePackage) =>
    toParsedDependency(lockfilePackage, directs, usedDirectNames),
  );

  return [...collected, ...directs.filter((direct) => !usedDirectNames.has(direct.packageName))];
}

export function listLockfilePackages(
  packageLock?: Record<string, unknown>,
): LockfilePackage[] {
  if (!packageLock || !isRecord(packageLock.packages)) {
    return [];
  }

  return Object.entries(packageLock.packages).flatMap(([installPath, entry]) => {
    if (installPath === "" || !installPath.includes(NODE_MODULES_SEGMENT) || !isRecord(entry)) {
      return [];
    }
    const packageName = packageNameFromInstallPath(installPath);
    if (!packageName) {
      return [];
    }
    return [
      {
        installPath,
        packageName,
        version: typeof entry.version === "string" ? entry.version : null,
        isDev: entry.dev === true,
      },
    ];
  });
}

export function packageNameFromInstallPath(installPath: string): string | null {
  const markerIndex = installPath.lastIndexOf(NODE_MODULES_SEGMENT);
  if (markerIndex === -1) {
    return null;
  }
  const packageName = installPath.slice(markerIndex + NODE_MODULES_SEGMENT.length);
  return packageName === "" ? null : packageName;
}

function toParsedDependency(
  lockfilePackage: LockfilePackage,
  directs: ParsedDependency[],
  usedDirectNames: Set<string>,
): ParsedDependency {
  const topLevelPath = `${NODE_MODULES_SEGMENT}${lockfilePackage.packageName}`;
  const direct = directs.find((candidate) => candidate.packageName === lockfilePackage.packageName);
  if (direct && lockfilePackage.installPath === topLevelPath) {
    usedDirectNames.add(direct.packageName);
    return { ...direct, installPath: lockfilePackage.installPath };
  }

  return {
    packageName: lockfilePackage.packageName,
    installPath: lockfilePackage.installPath,
    scope: lockfilePackage.isDev ? DependencyScope.DEV : DependencyScope.PROD,
    declaredRange: lockfilePackage.version ?? TRANSITIVE_DECLARED_RANGE,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
