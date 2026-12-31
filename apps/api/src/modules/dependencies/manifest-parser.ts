import { DependencyScope } from "@sscs/shared";
import { ERROR_MESSAGES } from "../../constants/index.js";
import { ValidationError } from "../../errors/app-error.js";
import { assertValidPackageName } from "./npm-package-name.js";

export type ParsedDependency = {
  packageName: string;
  installPath: string;
  scope: typeof DependencyScope.PROD | typeof DependencyScope.DEV;
  declaredRange: string;
};

export function parseManifest(packageJson: Record<string, unknown>): ParsedDependency[] {
  const production = readDependencyBlock(packageJson.dependencies, DependencyScope.PROD);
  const development = readDependencyBlock(packageJson.devDependencies, DependencyScope.DEV);
  const productionByName = new Map(
    production.map((dependency) => [dependency.packageName, dependency]),
  );

  const developmentOnly = development.filter((dependency) => {
    const existing = productionByName.get(dependency.packageName);
    if (!existing) {
      return true;
    }
    if (existing.declaredRange.trim() !== dependency.declaredRange.trim()) {
      throw new ValidationError(
        `${ERROR_MESSAGES.CONFLICTING_DEPENDENCY_RANGES}: ${dependency.packageName}`,
      );
    }
    return false;
  });

  return [...production, ...developmentOnly];
}

function readDependencyBlock(block: unknown, scope: ParsedDependency["scope"]): ParsedDependency[] {
  if (block === undefined) {
    return [];
  }
  if (!isRecord(block)) {
    throw new ValidationError(ERROR_MESSAGES.INVALID_DEPENDENCY_BLOCK);
  }

  return Object.entries(block).map(([packageName, declaredRange]) => {
    assertValidPackageName(packageName);
    if (typeof declaredRange !== "string" || declaredRange.trim() === "") {
      throw new ValidationError(`${ERROR_MESSAGES.INVALID_DEPENDENCY_VERSION}: ${packageName}`);
    }
    return { packageName, installPath: packageName, scope, declaredRange };
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
