-- Allow owners to record that they reopened a finding.
ALTER TYPE "AuditAction" ADD VALUE 'FINDING_REOPENED';

-- Close findings belonging to dependencies that are no longer installed.
UPDATE "findings"
SET "status" = 'RESOLVED'
FROM "dependencies"
WHERE "findings"."dependencyId" = "dependencies"."id"
  AND "dependencies"."isCurrent" = false
  AND "findings"."status" <> 'RESOLVED';
