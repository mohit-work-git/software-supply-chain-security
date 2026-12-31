export const DependencyScope = {
  PROD: "PROD",
  DEV: "DEV",
} as const;

export type DependencyScope = (typeof DependencyScope)[keyof typeof DependencyScope];
