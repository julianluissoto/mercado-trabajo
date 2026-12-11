-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('NONE', 'PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('VIEW', 'CONTACT');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('OPEN', 'CLOSED');

-- DropIndex
DROP INDEX "Profile_ratingAvg_idx";

-- DropIndex
DROP INDEX "Profile_trade_idx";

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "coverageKm" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "experienceYears" INTEGER,
ADD COLUMN     "featuredUntil" TIMESTAMP(3),
ADD COLUMN     "paymentMethods" TEXT[],
ADD COLUMN     "ratingScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "refsConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "schedule" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "trades" TEXT[],
ADD COLUMN     "urgent24h" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "verificationNote" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "visitFee" INTEGER;

-- Migración de datos: trade → trades[], verified → verificationStatus
UPDATE "Profile" SET "trades" = ARRAY["trade"], "paymentMethods" = ARRAY[]::TEXT[];
UPDATE "Profile" SET "verificationStatus" = 'APPROVED' WHERE "verified" = true;
-- Promedio bayesiano (C = 3, m = 4.0; ver src/lib/ranking.ts)
UPDATE "Profile" SET "ratingScore" = CASE WHEN "ratingCount" = 0 THEN 0
  ELSE (3 * 4.0 + "ratingAvg" * "ratingCount") / (3 + "ratingCount") END;
ALTER TABLE "Profile" DROP COLUMN "trade", DROP COLUMN "verified";

-- AlterTable
ALTER TABLE "ProfileMedia" ADD COLUMN     "storagePath" TEXT;

-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "contacted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "repliedAt" TIMESTAMP(3),
ADD COLUMN     "reply" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "notifyEmail" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "ProfileEvent" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "type" "EventType" NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favorite" (
    "userId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("userId","profileId")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reviewId" TEXT,
    "profileId" TEXT,
    "reason" TEXT NOT NULL,
    "details" TEXT NOT NULL DEFAULT '',
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobRequest" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "trade" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "status" "JobStatus" NOT NULL DEFAULT 'OPEN',
    "provinciaId" TEXT NOT NULL,
    "provinciaNombre" TEXT NOT NULL,
    "localidadId" TEXT NOT NULL,
    "localidadNombre" TEXT NOT NULL,
    "departamento" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lon" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobResponse" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobResponse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProfileEvent_profileId_type_createdAt_idx" ON "ProfileEvent"("profileId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "ProfileEvent_userId_profileId_type_idx" ON "ProfileEvent"("userId", "profileId", "type");

-- CreateIndex
CREATE INDEX "Favorite_profileId_idx" ON "Favorite"("profileId");

-- CreateIndex
CREATE INDEX "Report_status_idx" ON "Report"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Report_reporterId_reviewId_key" ON "Report"("reporterId", "reviewId");

-- CreateIndex
CREATE INDEX "JobRequest_status_trade_idx" ON "JobRequest"("status", "trade");

-- CreateIndex
CREATE INDEX "JobRequest_authorId_idx" ON "JobRequest"("authorId");

-- CreateIndex
CREATE INDEX "JobResponse_profileId_idx" ON "JobResponse"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "JobResponse_requestId_profileId_key" ON "JobResponse"("requestId", "profileId");

-- CreateIndex
CREATE INDEX "Profile_trades_idx" ON "Profile" USING GIN ("trades");

-- CreateIndex
CREATE INDEX "Profile_lat_lon_idx" ON "Profile"("lat", "lon");

-- CreateIndex
CREATE INDEX "Profile_ratingScore_idx" ON "Profile"("ratingScore");

-- CreateIndex
CREATE INDEX "Profile_verificationStatus_idx" ON "Profile"("verificationStatus");

-- AddForeignKey
ALTER TABLE "ProfileEvent" ADD CONSTRAINT "ProfileEvent_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileEvent" ADD CONSTRAINT "ProfileEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobRequest" ADD CONSTRAINT "JobRequest_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobResponse" ADD CONSTRAINT "JobResponse_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "JobRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobResponse" ADD CONSTRAINT "JobResponse_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Agregado a mano
-- ---------------------------------------------------------------------------
ALTER TABLE "Profile" ALTER COLUMN "trades" SET NOT NULL, ALTER COLUMN "trades" SET DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Profile" ALTER COLUMN "paymentMethods" SET NOT NULL, ALTER COLUMN "paymentMethods" SET DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "Profile" ADD CONSTRAINT "Profile_trades_check" CHECK (cardinality("trades") BETWEEN 1 AND 3);
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_coverageKm_check" CHECK ("coverageKm" BETWEEN 1 AND 200);
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_visitFee_check" CHECK ("visitFee" IS NULL OR "visitFee" >= 0);
ALTER TABLE "Review" ADD CONSTRAINT "Review_photos_check" CHECK (cardinality("photos") <= 3);
ALTER TABLE "Review" ADD CONSTRAINT "Review_reply_check" CHECK ("reply" IS NULL OR char_length("reply") BETWEEN 2 AND 1000);
ALTER TABLE "JobRequest" ADD CONSTRAINT "JobRequest_photos_check" CHECK (cardinality("photos") <= 3);
ALTER TABLE "JobRequest" ADD CONSTRAINT "JobRequest_description_check" CHECK (char_length("description") BETWEEN 20 AND 2000);
ALTER TABLE "JobResponse" ADD CONSTRAINT "JobResponse_message_check" CHECK (char_length("message") BETWEEN 10 AND 1000);
ALTER TABLE "Report" ADD CONSTRAINT "Report_target_check" CHECK ("reviewId" IS NOT NULL OR "profileId" IS NOT NULL);

-- RLS sin políticas en las tablas nuevas (bloquea la Data API pública de Supabase)
ALTER TABLE "ProfileEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Favorite"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Report"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "JobRequest"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "JobResponse"  ENABLE ROW LEVEL SECURITY;
