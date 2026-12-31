-- Store invite keys as lookup hashes plus a recoverable cipher.
ALTER TABLE "projects" ADD COLUMN "inviteKeyCipher" TEXT;
