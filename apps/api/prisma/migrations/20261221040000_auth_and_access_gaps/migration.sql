-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('LOGIN', 'PASSWORD_RESET');

-- AlterTable
ALTER TABLE "users" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "projects" ADD COLUMN "inviteKeyExpiresAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "login_otps" ADD COLUMN "purpose" "OtpPurpose" NOT NULL DEFAULT 'LOGIN';
