/*
 Warnings:
 
 - A unique constraint covering the columns `[lessonBlockId]` on the table `Exercises` will be added. If there are existing duplicate values, this will fail.
 - Added the required column `lessonBlockId` to the `Exercises` table without a default value. This is not possible if the table is not empty.
 
 */
-- DropForeignKey
ALTER TABLE "Attempts" DROP CONSTRAINT "Attempts_exerciseId_fkey";
-- DropForeignKey
ALTER TABLE "Attempts" DROP CONSTRAINT "Attempts_userId_fkey";
-- DropForeignKey
ALTER TABLE "Exercise_Options" DROP CONSTRAINT "Exercise_Options_exerciseId_fkey";
-- DropForeignKey
ALTER TABLE "Lesson_Blocks" DROP CONSTRAINT "Lesson_Blocks_exerciseId_fkey";
-- DropForeignKey
ALTER TABLE "Lesson_block_progress" DROP CONSTRAINT "Lesson_block_progress_blockId_fkey";
-- DropForeignKey
ALTER TABLE "Lesson_block_progress" DROP CONSTRAINT "Lesson_block_progress_userId_fkey";
-- DropForeignKey
ALTER TABLE "Lesson_progress" DROP CONSTRAINT "Lesson_progress_lessonId_fkey";
-- DropForeignKey
ALTER TABLE "Lesson_progress" DROP CONSTRAINT "Lesson_progress_userId_fkey";
-- AlterTable
ALTER TABLE "Exercises"
ADD COLUMN "lessonBlockId" UUID;
UPDATE "Exercises" AS e
SET "lessonBlockId" = lb."id"
FROM "Lesson_Blocks" AS lb
WHERE lb."exerciseId" = e."id";
ALTER TABLE "Exercises"
ALTER COLUMN "lessonBlockId"
SET NOT NULL;
DROP INDEX "Lesson_Blocks_exerciseId_key";
ALTER TABLE "Lesson_Blocks" DROP COLUMN "exerciseId";
-- CreateIndex
CREATE UNIQUE INDEX "Exercises_lessonBlockId_key" ON "Exercises"("lessonBlockId");
-- AddForeignKey
ALTER TABLE "Exercises"
ADD CONSTRAINT "Exercises_lessonBlockId_fkey" FOREIGN KEY ("lessonBlockId") REFERENCES "Lesson_Blocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Attempts"
ADD CONSTRAINT "Attempts_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Attempts"
ADD CONSTRAINT "Attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Exercise_Options"
ADD CONSTRAINT "Exercise_Options_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Lesson_progress"
ADD CONSTRAINT "Lesson_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Lesson_progress"
ADD CONSTRAINT "Lesson_progress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Lesson_block_progress"
ADD CONSTRAINT "Lesson_block_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "Lesson_block_progress"
ADD CONSTRAINT "Lesson_block_progress_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "Lesson_Blocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;