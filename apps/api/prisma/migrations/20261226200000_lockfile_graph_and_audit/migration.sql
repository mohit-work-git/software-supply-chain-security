-- Record remaining project lifecycle actions.
ALTER TYPE "AuditAction" ADD VALUE 'CONTRIBUTOR_REMOVED';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_RENAMED';
ALTER TYPE "AuditAction" ADD VALUE 'PROJECT_ARCHIVED';
ALTER TYPE "AuditAction" ADD VALUE 'INVITE_KEY_ROTATED';

-- Identify current dependencies by install path so nested lockfile packages can coexist.
ALTER TABLE "dependencies" ADD COLUMN "installPath" TEXT;
UPDATE "dependencies" SET "installPath" = "packageName" WHERE "installPath" IS NULL;
ALTER TABLE "dependencies" ALTER COLUMN "installPath" SET NOT NULL;

DROP INDEX "dependencies_current_project_package_scope_key";
CREATE UNIQUE INDEX "dependencies_current_project_install_path_key"
ON "dependencies" ("projectId", "installPath")
WHERE "isCurrent" = true;
