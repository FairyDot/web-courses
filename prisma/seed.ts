import 'dotenv/config';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { htmlModules } from './html-course.js';

const courseId = '11111111-1111-4111-8111-111111111111';
const courseName = 'Основы HTML';

function seedId(key: string): string {
  const hex = createHash('sha256').update(`${courseId}/${key}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

async function findOriginalLesson(tx: Prisma.TransactionClient) {
  const module = await tx.module.findFirst({
    where: { courseId, position: 1, name: { in: ['HTML', 'Основы HTML'] } },
    select: { id: true },
  });
  if (!module) return null;

  const lesson = await tx.lesson.findFirst({
    where: { moduleId: module.id, position: 1, name: 'Знакомство с HTML' },
    select: {
      id: true,
      lessonBlocks: {
        where: { position: { in: [1, 2] } },
        select: {
          id: true,
          position: true,
          type: true,
          exercise: {
            select: {
              id: true,
              title: true,
              exerciseOptions: { select: { id: true, option: true } },
            },
          },
        },
      },
    },
  });
  const textBlock = lesson?.lessonBlocks.find(
    (block) => block.position === 1 && block.type === 'TEXT',
  );
  const exerciseBlock = lesson?.lessonBlocks.find(
    (block) =>
      block.position === 2 &&
      block.type === 'EXERCISE' &&
      ['Найди тег абзаца', 'Какой тег обозначает абзац?'].includes(
        block.exercise?.title ?? '',
      ),
  );
  return { module, lesson, textBlock, exerciseBlock };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL не задан');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    await prisma.$transaction(
      async (tx) => {
        const original = await findOriginalLesson(tx);
        await tx.course.upsert({
          where: { id: courseId },
          create: { id: courseId, name: courseName },
          update: { name: courseName },
        });

        const tag = await tx.tag.upsert({
          where: { name: 'HTML' },
          create: { name: 'HTML' },
          update: {},
        });

        for (const [moduleIndex, moduleContent] of htmlModules.entries()) {
          const moduleKey = moduleContent.key;
          const originalModule = moduleIndex === 0 ? original : null;
          const moduleId = originalModule?.module.id ?? seedId(moduleKey);
          const moduleData = {
            name: moduleContent.name,
            position: moduleIndex + 1,
            courseId,
          };
          await tx.module.upsert({
            where: { id: moduleId },
            create: { id: moduleId, ...moduleData },
            update: moduleData,
          });

          for (const [
            lessonIndex,
            lessonContent,
          ] of moduleContent.lessons.entries()) {
            const lessonKey = `${moduleKey}/${lessonContent.key}`;
            const originalLesson = lessonIndex === 0 ? originalModule : null;
            const lessonId = originalLesson?.lesson?.id ?? seedId(lessonKey);
            const lessonData = {
              name: lessonContent.name,
              description: lessonContent.description,
              position: lessonIndex + 1,
              moduleId,
            };
            await tx.lesson.upsert({
              where: { id: lessonId },
              create: { id: lessonId, ...lessonData },
              update: lessonData,
            });

            const textBlockId =
              originalLesson?.textBlock?.id ?? seedId(`${lessonKey}/theory`);
            const textData = {
              type: 'TEXT' as const,
              content: [
                '## Теория',
                '',
                lessonContent.theory,
                '',
                '### Пример',
                '',
                '```html',
                lessonContent.example,
                '```',
                '',
                '### Практика',
                '',
                'Выполни два задания под примером.',
              ].join('\n'),
              position: 1,
              lessonId,
            };
            await tx.lessonBlock.upsert({
              where: { id: textBlockId },
              create: { id: textBlockId, ...textData },
              update: textData,
            });

            for (const [
              exerciseIndex,
              exercise,
            ] of lessonContent.exercises.entries()) {
              const exerciseKey = `${lessonKey}/exercise-${exerciseIndex + 1}`;
              const originalBlock =
                exerciseIndex === 0 ? originalLesson?.exerciseBlock : undefined;
              const exerciseId =
                originalBlock?.exercise?.id ?? seedId(exerciseKey);
              const exerciseData = {
                title:
                  exercise.type === 'TEXT_INPUT'
                    ? 'Впиши ответ'
                    : exercise.type === 'MULTIPLE_CHOICE'
                      ? 'Выбери все правильные варианты'
                      : exercise.question,
                description: exercise.question,
                type: exercise.type,
                acceptedAnswers:
                  exercise.type === 'TEXT_INPUT'
                    ? [...exercise.acceptedAnswers]
                    : [],
                tags: { connect: { id: tag.id } },
              };
              await tx.exercise.upsert({
                where: { id: exerciseId },
                create: { id: exerciseId, ...exerciseData },
                update: exerciseData,
              });

              if (exercise.type !== 'TEXT_INPUT') {
                for (const [
                  optionIndex,
                  option,
                ] of exercise.options.entries()) {
                  const originalOption =
                    originalBlock?.exercise?.exerciseOptions.find(
                      (row) => row.option === option,
                    );
                  const optionId =
                    originalOption?.id ??
                    seedId(`${exerciseKey}/option-${optionIndex + 1}`);
                  const optionData = {
                    option,
                    position: optionIndex + 1,
                    isValid: exercise.correctIndexes.includes(optionIndex),
                    exerciseId,
                  };
                  await tx.exerciseOption.upsert({
                    where: { id: optionId },
                    create: { id: optionId, ...optionData },
                    update: optionData,
                  });
                }
              }

              const blockId =
                originalBlock?.id ?? seedId(`${exerciseKey}/block`);
              const blockData = {
                type: 'EXERCISE' as const,
                position: exerciseIndex + 2,
                lessonId,
                exerciseId,
              };
              await tx.lessonBlock.upsert({
                where: { id: blockId },
                create: { id: blockId, ...blockData },
                update: blockData,
              });
            }
          }
        }
      },
      { timeout: 30_000 },
    );

    console.log(`Курс «${courseName}» готов. ID: ${courseId}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
