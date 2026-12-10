import 'dotenv/config';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { htmlModules } from './html-course.js';
import type { ModuleContent } from './html-course.js';
import { cssModules } from './css-course.js';
import { jsModules } from './js-course.js';
import { cardDeck, cardName } from './cards.js';

type Tx = Prisma.TransactionClient;

type CourseContent = {
  id: string;
  name: string;
  description: string;
  lang: string;
  modules: readonly ModuleContent[];
};

const htmlCourse: CourseContent = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'HTML: от первой страницы до готового сайта',
  description:
    'Разметка с нуля: теги, ссылки, картинки, таблицы и формы. В конце соберёшь страницу, которую не стыдно показать.',
  lang: 'html',
  modules: htmlModules,
};
const cssCourse: CourseContent = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'CSS: оформление и раскладка',
  description:
    'Селекторы, цвета, шрифты и блочная модель, а потом Flexbox и Grid — чтобы страница выглядела так, как задумано.',
  lang: 'css',
  modules: cssModules,
};
const jsCourse: CourseContent = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'JavaScript: поведение страницы',
  description:
    'Переменные, условия, функции и события: учим страницу отвечать на клики и ввод пользователя.',
  lang: 'js',
  modules: jsModules,
};

function seedId(courseId: string, key: string): string {
  const hex = createHash('sha256').update(`${courseId}/${key}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

type OriginalLesson = Awaited<ReturnType<typeof findOriginalLesson>>;

async function findOriginalLesson(tx: Tx) {
  const module = await tx.module.findFirst({
    where: { courseId: htmlCourse.id, position: 1, name: { in: ['HTML', 'Основы HTML'] } },
    select: { id: true },
  });
  if (!module) return null;

  const lesson = await tx.lesson.findFirst({
    where: { moduleId: module.id, position: 1, name: 'Знакомство с HTML' },
    select: {
      id: true,
      lessonBlocks: {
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
      block.type === 'EXERCISE' &&
      ['Найди тег абзаца', 'Какой тег обозначает абзац?'].includes(
        block.exercise?.title ?? '',
      ),
  );
  return { module, lesson, textBlock, exerciseBlock };
}

async function findAuthor(tx: Tx, courseId: string) {
  const existing = await tx.course.findUnique({ where: { id: courseId }, select: { authorId: true } });
  if (existing?.authorId) return existing.authorId;
  const requested = process.env.SEED_AUTHOR_ID;
  const author = await tx.user.findFirst({
    where: { ...(requested ? { id: requested } : {}), role: { in: ['ADMIN', 'AUTHOR'] } },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });
  if (!author) {
    throw new Error('Для нового курса нужен существующий ADMIN или AUTHOR. Укажи его UUID в SEED_AUTHOR_ID.');
  }
  return author.id;
}

async function seedCourse(
  tx: Tx,
  course: CourseContent,
  tagIds: Map<string, string>,
  original: OriginalLesson = null,
) {
  const id = (key: string) => seedId(course.id, key);
  const authorId = await findAuthor(tx, course.id);
  await tx.course.upsert({
    where: { id: course.id },
    create: { id: course.id, name: course.name, description: course.description, status: 'PUBLISHED', publishedAt: new Date(), authorId },
    update: { name: course.name, description: course.description },
  });

  for (const [moduleIndex, moduleContent] of course.modules.entries()) {
    const moduleKey = moduleContent.key;
    const originalModule = moduleIndex === 0 ? original : null;
    const moduleId = originalModule?.module.id ?? id(moduleKey);
    const moduleData = { name: moduleContent.name, position: moduleIndex + 1, courseId: course.id };
    await tx.module.upsert({
      where: { id: moduleId },
      create: { id: moduleId, ...moduleData },
      update: moduleData,
    });

    for (const [lessonIndex, lessonContent] of moduleContent.lessons.entries()) {
      const lessonKey = `${moduleKey}/${lessonContent.key}`;
      const originalLesson = lessonIndex === 0 ? originalModule : null;
      const lessonId = originalLesson?.lesson?.id ?? id(lessonKey);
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

      const textBlockId = originalLesson?.textBlock?.id ?? id(`${lessonKey}/theory`);
      const textData = {
        type: 'TEXT' as const,
        content: [
          lessonContent.theory,
          ...(lessonContent.image
            ? [`![${lessonContent.image.alt}](${lessonContent.image.src})`, `*${lessonContent.image.caption}*`]
            : []),
        ].join('\n\n'),
        position: 1,
        lessonId,
      };
      await tx.lessonBlock.upsert({
        where: { id: textBlockId },
        create: { id: textBlockId, ...textData },
        update: textData,
      });

      const workshopId = id(`${lessonKey}/workshop`);
      const workshopData = {
        type: 'TEXT' as const,
        content: [
          '## Разбор и самостоятельная практика',
          lessonContent.workshop,
          '### Код для изучения',
          '```' + course.lang + '\n' + lessonContent.example + '\n```',
          `После разбора выполни задания ниже. Их в этом уроке: ${lessonContent.exercises.length}.`,
        ].join('\n\n'),
        position: 2,
        lessonId,
      };
      await tx.lessonBlock.upsert({
        where: { id: workshopId },
        create: { id: workshopId, ...workshopData },
        update: workshopData,
      });

      for (const [exerciseIndex, exercise] of lessonContent.exercises.entries()) {
        const exerciseKey = `${lessonKey}/exercise-${exerciseIndex + 1}`;
        const originalBlock = exerciseIndex === 0 ? originalLesson?.exerciseBlock : undefined;
        const exerciseId = originalBlock?.exercise?.id ?? id(exerciseKey);
        const blockId = originalBlock?.id ?? id(`${exerciseKey}/block`);
        const blockData = { type: 'EXERCISE' as const, position: exerciseIndex + 3, lessonId };
        await tx.lessonBlock.upsert({
          where: { id: blockId },
          create: { id: blockId, ...blockData },
          update: blockData,
        });

        const exerciseData = {
          lessonBlock: { connect: { id: blockId } },
          title:
            exercise.type === 'TEXT_INPUT'
              ? 'Впиши ответ'
              : exercise.type === 'MULTIPLE_CHOICE'
                ? 'Выбери все правильные варианты'
                : exercise.question,
          description: exercise.question,
          type: exercise.type,
          acceptedAnswers: exercise.type === 'TEXT_INPUT' ? [...exercise.acceptedAnswers] : [],
          tags: { connect: exercise.tags.map((name) => ({ id: tagIds.get(name)! })) },
        };
        await tx.exercise.upsert({
          where: { id: exerciseId },
          create: { id: exerciseId, ...exerciseData },
          update: exerciseData,
        });

        if (exercise.type !== 'TEXT_INPUT') {
          for (const [optionIndex, option] of exercise.options.entries()) {
            const originalOption = originalBlock?.exercise?.exerciseOptions.find((row) => row.option === option);
            const optionId = originalOption?.id ?? id(`${exerciseKey}/option-${optionIndex + 1}`);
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
      }
    }
  }
}

const cardTag = (suit: string) => (suit === 'JS' ? 'JavaScript' : suit);

async function seedCards(tx: Tx, tagIds: Map<string, string>) {
  const cardHasType = 'type' in Prisma.CardScalarFieldEnum;
  for (const [index, card] of cardDeck.entries()) {
    const data: Record<string, unknown> = {
      name: cardName(card, index),
      content: card.content,
      correctAnswer: card.correctAnswer,
      TagId: { connect: { id: tagIds.get(cardTag(card.suit))! } },
      ...(cardHasType ? { type: card.type } : {}),
    };
    const id = seedId(htmlCourse.id, `card/${card.key}`);
    await tx.card.upsert({
      where: { id },
      create: { id, ...data } as Prisma.CardCreateInput,
      update: data as Prisma.CardUpdateInput,
    });
  }
  return cardHasType;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL не задан');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const courses = [htmlCourse, cssCourse, jsCourse];

  try {
    let cardTypes = false;
    await prisma.$transaction(
      async (tx) => {
        const tagNames = new Set<string>([
          ...cardDeck.map((c) => cardTag(c.suit)),
          ...courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => l.exercises.flatMap((e) => [...e.tags])))),
        ]);
        const tagIds = new Map<string, string>();
        for (const name of tagNames) {
          const tag = await tx.tag.upsert({ where: { name }, create: { name }, update: {} });
          tagIds.set(name, tag.id);
        }

        await seedCourse(tx, htmlCourse, tagIds, await findOriginalLesson(tx));
        await seedCourse(tx, cssCourse, tagIds);
        await seedCourse(tx, jsCourse, tagIds);
        cardTypes = await seedCards(tx, tagIds);
      },
      { timeout: 180_000 },
    );

    for (const course of courses) {
      const lessons = course.modules.flatMap((m) => m.lessons);
      console.log(
        `«${course.name}»: модулей ${course.modules.length}, уроков ${lessons.length}, заданий ${lessons.reduce((n, l) => n + l.exercises.length, 0)}. ID: ${course.id}`,
      );
    }
    console.log(
      `Карточек: ${cardDeck.length} (ввод ответа: ${cardDeck.filter((c) => c.type === 'INPUT').length}, теория: ${cardDeck.filter((c) => c.type === 'THEORY').length}).` +
        (cardTypes ? '' : ' Поля Card.type в схеме пока нет — тип карточек не записан.'),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
