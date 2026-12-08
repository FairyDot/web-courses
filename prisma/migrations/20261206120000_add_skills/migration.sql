-- CreateTable
CREATE TABLE "SkillDomain" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "SkillDomain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skill" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "skillDomainId" UUID NOT NULL,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrerequisiteSkill" (
    "prerequisiteId" UUID NOT NULL,
    "skillId" UUID NOT NULL,

    CONSTRAINT "PrerequisiteSkill_pkey" PRIMARY KEY ("prerequisiteId","skillId")
);

-- CreateTable
CREATE TABLE "LessonSkill" (
    "lessonId" UUID NOT NULL,
    "skillId" UUID NOT NULL,

    CONSTRAINT "LessonSkill_pkey" PRIMARY KEY ("lessonId","skillId")
);

-- CreateTable
CREATE TABLE "ExerciseSkill" (
    "exerciseId" UUID NOT NULL,
    "skillId" UUID NOT NULL,

    CONSTRAINT "ExerciseSkill_pkey" PRIMARY KEY ("exerciseId","skillId")
);

-- CreateIndex
CREATE INDEX "PrerequisiteSkill_skillId_idx" ON "PrerequisiteSkill"("skillId");

-- CreateIndex
CREATE INDEX "LessonSkill_skillId_idx" ON "LessonSkill"("skillId");

-- CreateIndex
CREATE INDEX "ExerciseSkill_skillId_idx" ON "ExerciseSkill"("skillId");

-- AddForeignKey
ALTER TABLE "Skill" ADD CONSTRAINT "Skill_skillDomainId_fkey" FOREIGN KEY ("skillDomainId") REFERENCES "SkillDomain"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrerequisiteSkill" ADD CONSTRAINT "PrerequisiteSkill_prerequisiteId_fkey" FOREIGN KEY ("prerequisiteId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrerequisiteSkill" ADD CONSTRAINT "PrerequisiteSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonSkill" ADD CONSTRAINT "LessonSkill_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonSkill" ADD CONSTRAINT "LessonSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExerciseSkill" ADD CONSTRAINT "ExerciseSkill_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExerciseSkill" ADD CONSTRAINT "ExerciseSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;
