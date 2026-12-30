-- CreateEnum
CREATE TYPE "VoiceLeadQuality" AS ENUM ('COLD', 'WARM', 'HOT', 'VERY_HOT');

-- AlterTable
ALTER TABLE "voice_reports" ADD COLUMN     "leadQuality" "VoiceLeadQuality",
ADD COLUMN     "leadScore" INTEGER,
ADD COLUMN     "nextAction" TEXT,
ADD COLUMN     "priority" TEXT;
