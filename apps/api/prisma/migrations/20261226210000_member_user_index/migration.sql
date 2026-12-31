-- Speed list-for-member lookups by user.
CREATE INDEX "project_members_userId_idx" ON "project_members"("userId");
