export const ContributorPackagePermission = {
  CANNOT_MODIFY: "CANNOT_MODIFY",
  APPROVAL_REQUIRED: "APPROVAL_REQUIRED",
  CAN_MODIFY: "CAN_MODIFY",
} as const;

export type ContributorPackagePermission =
  (typeof ContributorPackagePermission)[keyof typeof ContributorPackagePermission];
