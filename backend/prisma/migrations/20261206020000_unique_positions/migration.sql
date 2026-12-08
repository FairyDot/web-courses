BEGIN;
LOCK TABLE "Modules", "Lessons", "Lesson_Blocks", "Exercise_Options" IN SHARE ROW EXCLUSIVE MODE;

-- Only repair siblings with duplicate or invalid positions. UUID breaks existing ties.
WITH affected AS (
  SELECT "courseId" FROM "Modules" GROUP BY "courseId"
  HAVING min("position") < 1 OR count(*) <> count(DISTINCT "position")
), ordered AS (
  SELECT id, row_number() OVER (PARTITION BY "courseId" ORDER BY "position", id)::integer AS pos
  FROM "Modules" JOIN affected USING ("courseId")
)
UPDATE "Modules" AS t SET "position" = ordered.pos
FROM ordered WHERE t.id = ordered.id AND t."position" <> ordered.pos;

ALTER TABLE "Modules" ADD CONSTRAINT "Modules_positive_position" CHECK ("position" > 0);
CREATE UNIQUE INDEX "Modules_courseId_position_key" ON "Modules"("courseId", "position");

-- Only repair siblings with duplicate or invalid positions. UUID breaks existing ties.
WITH affected AS (
  SELECT "moduleId" FROM "Lessons" GROUP BY "moduleId"
  HAVING min("position") < 1 OR count(*) <> count(DISTINCT "position")
), ordered AS (
  SELECT id, row_number() OVER (PARTITION BY "moduleId" ORDER BY "position", id)::integer AS pos
  FROM "Lessons" JOIN affected USING ("moduleId")
)
UPDATE "Lessons" AS t SET "position" = ordered.pos
FROM ordered WHERE t.id = ordered.id AND t."position" <> ordered.pos;

ALTER TABLE "Lessons" ADD CONSTRAINT "Lessons_positive_position" CHECK ("position" > 0);
CREATE UNIQUE INDEX "Lessons_moduleId_position_key" ON "Lessons"("moduleId", "position");

-- Only repair siblings with duplicate or invalid positions. UUID breaks existing ties.
WITH affected AS (
  SELECT "lessonId" FROM "Lesson_Blocks" GROUP BY "lessonId"
  HAVING min("position") < 1 OR count(*) <> count(DISTINCT "position")
), ordered AS (
  SELECT id, row_number() OVER (PARTITION BY "lessonId" ORDER BY "position", id)::integer AS pos
  FROM "Lesson_Blocks" JOIN affected USING ("lessonId")
)
UPDATE "Lesson_Blocks" AS t SET "position" = ordered.pos
FROM ordered WHERE t.id = ordered.id AND t."position" <> ordered.pos;

ALTER TABLE "Lesson_Blocks" ADD CONSTRAINT "Lesson_Blocks_positive_position" CHECK ("position" > 0);
CREATE UNIQUE INDEX "Lesson_Blocks_lessonId_position_key" ON "Lesson_Blocks"("lessonId", "position");

-- Only repair siblings with duplicate or invalid positions. UUID breaks existing ties.
WITH affected AS (
  SELECT "exerciseId" FROM "Exercise_Options" GROUP BY "exerciseId"
  HAVING min("position") < 1 OR count(*) <> count(DISTINCT "position")
), ordered AS (
  SELECT id, row_number() OVER (PARTITION BY "exerciseId" ORDER BY "position", id)::integer AS pos
  FROM "Exercise_Options" JOIN affected USING ("exerciseId")
)
UPDATE "Exercise_Options" AS t SET "position" = ordered.pos
FROM ordered WHERE t.id = ordered.id AND t."position" <> ordered.pos;

ALTER TABLE "Exercise_Options" ADD CONSTRAINT "Exercise_Options_positive_position" CHECK ("position" > 0);
CREATE UNIQUE INDEX "Exercise_Options_exerciseId_position_key" ON "Exercise_Options"("exerciseId", "position");

COMMIT;
