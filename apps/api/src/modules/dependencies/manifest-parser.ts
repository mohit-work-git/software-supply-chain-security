import { DependencyScope } from "@sscs/shared";

export type ParsedDependency = {
  packageName: string;
  installPath: string;
  scope: typeof DependencyScope.PROD | typeof DependencyScope.DEV;
  declaredRange: string;
};

export function parseManifest(packageJson: Record<string, unknown>): ParsedDependency[] {
  return [
    ...readDependencyBlock(packageJson.dependencies, DependencyScope.PROD),
    ...readDependencyBlock(packageJson.devDependencies, DependencyScope.DEV),
  ];
}

function readDependencyBlock(block: unknown, scope: ParsedDependency["scope"]): ParsedDependency[] {
  if (!isRecord(block)) {
    return [];
  }

  return Object.entries(block).flatMap(([packageName, declaredRange]) => {
    if (typeof declaredRange !== "string" || declaredRange.trim() === "") {
      return [];
    }
    return [{ packageName, installPath: packageName, scope, declaredRange }];
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
