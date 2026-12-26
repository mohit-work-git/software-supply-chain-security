export const DependencySource = {
  LOCKFILE: "LOCKFILE",
  REGISTRY: "REGISTRY",
} as const;

export type DependencySource =
  (typeof DependencySource)[keyof typeof DependencySource];
