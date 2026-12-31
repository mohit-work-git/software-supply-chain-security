export const PROJECT_MANIFEST_STRINGS = {
  title: "Manifest",
  description: "Replace package.json and optionally package-lock.json for this project.",
  updating: "Updating manifest",
  updatingProgress: "Updating manifest…",
  submit: "Update manifest",
  applied: "Manifest applied and a scan was attempted.",
  pending: "The change is waiting for owner approval.",
  blocked: "You cannot change packages on this project.",
  archived: "Archived projects cannot change packages.",
  packageLockHint: "Optional. Lockfile versions win over registry resolution.",
} as const;
