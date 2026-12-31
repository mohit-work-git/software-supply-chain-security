export interface IPackageRegistry {
  listVersions(packageName: string): Promise<string[]>;
}
