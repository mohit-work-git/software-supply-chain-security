import type { ContributorPackagePermission } from "../../enums/contributor-package-permission.js";
import type { Ecosystem } from "../../enums/ecosystem.js";
import type { MemberRole } from "../../enums/member-role.js";

export type CreateProjectRequestDto = {
  name: string;
  contributorPackagePermission: ContributorPackagePermission;
};

export type UpdateProjectRequestDto = {
  name: string;
};

export type InviteContributorRequestDto = {
  email: string;
};

export type ProjectMemberDto = {
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
};

export type ProjectDto = {
  id: string;
  name: string;
  ecosystem: Ecosystem;
  archived: boolean;
  contributorPackagePermission: ContributorPackagePermission;
  createdAt: string;
  updatedAt: string;
};
