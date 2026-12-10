-- CreateEnum
CREATE TYPE "CardType" AS ENUM ('INPUT', 'THEORY');

-- CreateEnum
CREATE TYPE "AchievementKind" AS ENUM ('FIRST_LESSON', 'LESSONS_DONE', 'MODULE_DONE', 'COURSE_DONE', 'NO_MISTAKES_LESSON', 'PERFECT_COURSE', 'STREAK', 'COURSES_DONE');

-- AlterTable
ALTER TABLE "Card" ADD COLUMN "type" "CardType" NOT NULL DEFAULT 'INPUT';

-- AlterTable
ALTER TABLE "Courses" ADD COLUMN "publishedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Enrollments" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User_activity" (
    "userId" UUID NOT NULL,
    "date" DATE NOT NULL,

    CONSTRAINT "User_activity_pkey" PRIMARY KEY ("userId","date")
);

-- CreateTable
CREATE TABLE "Tag_stats" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tagId" UUID NOT NULL,
    "mistakes" INTEGER NOT NULL DEFAULT 0,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "lastMistakeAt" TIMESTAMP(3),
    "lastReviewAt" TIMESTAMP(3),
    "dueAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tag_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Achievements" (
    "id" UUID NOT NULL,
    "courseId" UUID,
    "moduleId" UUID,
    "kind" "AchievementKind" NOT NULL,
    "threshold" INTEGER,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "generated" BOOLEAN NOT NULL DEFAULT true,
    "edited" BOOLEAN NOT NULL DEFAULT false,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User_achievements" (
    "userId" UUID NOT NULL,
    "achievementId" UUID NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_achievements_pkey" PRIMARY KEY ("userId","achievementId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Enrollments_userId_courseId_key" ON "Enrollments"("userId", "courseId");

-- CreateIndex
CREATE INDEX "Enrollments_courseId_idx" ON "Enrollments"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_stats_userId_tagId_key" ON "Tag_stats"("userId", "tagId");

-- CreateIndex
CREATE INDEX "Tag_stats_userId_dueAt_idx" ON "Tag_stats"("userId", "dueAt");

-- CreateIndex
CREATE INDEX "Achievements_courseId_idx" ON "Achievements"("courseId");

-- AddForeignKey
ALTER TABLE "Enrollments" ADD CONSTRAINT "Enrollments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Enrollments" ADD CONSTRAINT "Enrollments_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User_activity" ADD CONSTRAINT "User_activity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag_stats" ADD CONSTRAINT "Tag_stats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tag_stats" ADD CONSTRAINT "Tag_stats_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Achievements" ADD CONSTRAINT "Achievements_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Achievements" ADD CONSTRAINT "Achievements_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Modules"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User_achievements" ADD CONSTRAINT "User_achievements_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User_achievements" ADD CONSTRAINT "User_achievements_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "Achievements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: уже опубликованные курсы
UPDATE "Courses" SET "publishedAt" = "updatedAt" WHERE "status" = 'PUBLISHED';

-- Backfill: записи на курсы по уже пройденным блокам
INSERT INTO "Enrollments" ("id", "userId", "courseId", "startedAt")
SELECT gen_random_uuid(), p."userId", m."courseId", MIN(p."CompletedAt")
FROM "Lesson_block_progress" p
JOIN "Lesson_Blocks" b ON b."id" = p."blockId"
JOIN "Lessons" l ON l."id" = b."lessonId"
JOIN "Modules" m ON m."id" = l."moduleId"
GROUP BY p."userId", m."courseId";

-- Backfill: дни активности по прогрессу и попыткам
INSERT INTO "User_activity" ("userId", "date")
SELECT "userId", ("CompletedAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Moscow')::date FROM "Lesson_block_progress"
UNION
SELECT "userId", ("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Moscow')::date FROM "Attempts";
