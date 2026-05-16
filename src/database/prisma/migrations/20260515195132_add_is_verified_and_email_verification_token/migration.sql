-- AlterEnum
ALTER TYPE "token_type_enum" ADD VALUE 'email_verification';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_verified" BOOLEAN NOT NULL DEFAULT false;
