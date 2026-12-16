-- AlterTable
ALTER TABLE "VoicePrint" ADD COLUMN     "lockedUntil" TIMESTAMP(3),
ADD COLUMN     "pinFails" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pinHash" TEXT;
