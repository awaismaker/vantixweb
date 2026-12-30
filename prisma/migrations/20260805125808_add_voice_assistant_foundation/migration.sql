-- CreateEnum
CREATE TYPE "VoiceCallSource" AS ENUM ('HOMEPAGE', 'START_PROJECT', 'DISCOVERY_CALL');

-- CreateEnum
CREATE TYPE "VoiceConversationStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'ABANDONED', 'ERROR');

-- CreateEnum
CREATE TYPE "VoiceSpeaker" AS ENUM ('VISITOR', 'ASSISTANT');

-- CreateTable
CREATE TABLE "voice_sessions" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT,
    "callSource" "VoiceCallSource" NOT NULL,
    "status" "VoiceConversationStatus" NOT NULL DEFAULT 'ACTIVE',
    "currentState" TEXT NOT NULL DEFAULT 'idle',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "durationSeconds" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_transcripts" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "speaker" "VoiceSpeaker" NOT NULL,
    "text" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION,
    "order" INTEGER NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voice_transcripts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_reports" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "company" TEXT,
    "budget" TEXT,
    "timeline" TEXT,
    "country" TEXT,
    "state" TEXT,
    "city" TEXT,
    "business" TEXT,
    "projectType" TEXT,
    "currentWebsite" TEXT,
    "requiredPages" JSONB,
    "features" JSONB,
    "integrations" JSONB,
    "branding" TEXT,
    "deadline" TEXT,
    "urgency" TEXT,
    "painPoints" JSONB,
    "goals" JSONB,
    "traffic" TEXT,
    "marketing" TEXT,
    "seo" TEXT,
    "hosting" TEXT,
    "maintenance" TEXT,
    "notes" TEXT,
    "summary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_analytics" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "meta" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voice_analytics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "voice_sessions_callSource_createdAt_idx" ON "voice_sessions"("callSource", "createdAt");

-- CreateIndex
CREATE INDEX "voice_sessions_status_createdAt_idx" ON "voice_sessions"("status", "createdAt");

-- CreateIndex
CREATE INDEX "voice_transcripts_sessionId_order_idx" ON "voice_transcripts"("sessionId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "voice_reports_sessionId_key" ON "voice_reports"("sessionId");

-- CreateIndex
CREATE INDEX "voice_analytics_sessionId_createdAt_idx" ON "voice_analytics"("sessionId", "createdAt");

-- AddForeignKey
ALTER TABLE "voice_transcripts" ADD CONSTRAINT "voice_transcripts_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "voice_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_reports" ADD CONSTRAINT "voice_reports_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "voice_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_analytics" ADD CONSTRAINT "voice_analytics_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "voice_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
