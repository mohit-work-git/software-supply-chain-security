-- AlterTable
ALTER TABLE "projects" ADD COLUMN "inviteKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "projects_inviteKey_key" ON "projects"("inviteKey");

-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_actorId_fkey";

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
