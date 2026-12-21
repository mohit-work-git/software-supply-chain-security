-- Rename viewer membership to contributor
ALTER TYPE "MemberRole" RENAME VALUE 'VIEWER' TO 'CONTRIBUTOR';

CREATE TYPE "ContributorPackagePermission" AS ENUM ('CANNOT_MODIFY', 'APPROVAL_REQUIRED', 'CAN_MODIFY');
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TYPE "AuditAction" ADD VALUE 'CONTRIBUTOR_INVITED';
ALTER TYPE "AuditAction" ADD VALUE 'PACKAGE_CHANGE_REQUESTED';
ALTER TYPE "AuditAction" ADD VALUE 'PACKAGE_CHANGE_APPROVED';
ALTER TYPE "AuditAction" ADD VALUE 'PACKAGE_CHANGE_REJECTED';

ALTER TABLE "projects"
ADD COLUMN "contributorPackagePermission" "ContributorPackagePermission" NOT NULL DEFAULT 'CANNOT_MODIFY';

CREATE TABLE "package_change_requests" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "decidedById" TEXT,
    "packageJson" JSONB NOT NULL,
    "packageLock" JSONB,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "package_change_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "package_change_requests_projectId_status_idx" ON "package_change_requests"("projectId", "status");
CREATE INDEX "package_change_requests_requesterId_createdAt_idx" ON "package_change_requests"("requesterId", "createdAt");

ALTER TABLE "package_change_requests"
ADD CONSTRAINT "package_change_requests_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "package_change_requests"
ADD CONSTRAINT "package_change_requests_requesterId_fkey"
FOREIGN KEY ("requesterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "package_change_requests"
ADD CONSTRAINT "package_change_requests_decidedById_fkey"
FOREIGN KEY ("decidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
