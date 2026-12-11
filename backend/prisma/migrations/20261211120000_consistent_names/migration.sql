-- Единые имена в схеме и удаление того, что приложение не использует.
-- Всё переименовывается, а не пересоздаётся, поэтому данные сохраняются.

-- Тип задания: ExerciseType вместо Exercise_Type.
-- Заодно уходит старое значение CODE: такого типа заданий в приложении нет.
CREATE TYPE "ExerciseType" AS ENUM ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT_INPUT');
ALTER TABLE "Exercises"
  ALTER COLUMN "type" TYPE "ExerciseType" USING ("type"::text::"ExerciseType");
DROP TYPE "Exercise_Type";

-- Поле в camelCase, как остальные.
ALTER TABLE "Lesson_block_progress" RENAME COLUMN "CompletedAt" TO "completedAt";

-- Карточки: таблица во множественном числе, как остальные.
-- Tries_count и userAnswer хранили попытки одного пользователя в общей
-- карточке и нигде не использовались.
ALTER TABLE "Card" DROP COLUMN "Tries_count", DROP COLUMN "userAnswer";
ALTER TABLE "Card" RENAME TO "Cards";
ALTER TABLE "Cards" RENAME CONSTRAINT "Card_pkey" TO "Cards_pkey";

-- Прогресс урока считается из Lesson_block_progress, эта таблица не использовалась.
DROP TABLE "Lesson_progress";
