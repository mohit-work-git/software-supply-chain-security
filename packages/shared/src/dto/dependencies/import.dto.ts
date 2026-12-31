export type ImportProjectRequestDto = {
  name: string;
  packageJson: Record<string, unknown>;
  packageLock?: Record<string, unknown>;
};

export type ImportProjectResponseDto = {
  projectId: string;
  imported: number;
  resolved: number;
  unresolved: number;
  scanId: string | null;
};
