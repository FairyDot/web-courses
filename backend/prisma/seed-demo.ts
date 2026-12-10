import 'dotenv/config';
import { createHash, randomBytes } from 'node:crypto';
import { hash } from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import type { CourseStatus, Role } from '../src/generated/prisma/enums.js';
import { directions, type Check, type Direction } from './demo-content.js';

type Tx = Prisma.TransactionClient;
const profiles: { role: Role; slug: string; name: string }[] = [
  { role: 'USER', slug: 'student', name: 'Лена Орлова' },
  { role: 'AUTHOR', slug: 'author', name: 'Никита Волков' },
  { role: 'ADMIN', slug: 'admin', name: 'Вера Соколова' },
];
function id(key: string) {
  const h = createHash('sha256')
    .update('astra/demo/v1/' + key)
    .digest('hex');
  return [
    h.slice(0, 8),
    h.slice(8, 12),
    '4' + h.slice(13, 16),
    'a' + h.slice(17, 20),
    h.slice(20, 32),
  ].join('-');
}
function exerciseData(key: string, check: Check, topic: string) {
  return {
    id: id(key + '/exercise'),
    type: check.type,
    title: check.question,
    description: check.question,
    acceptedAnswers: check.type === 'TEXT_INPUT' ? check.answers : [],
    exerciseOptions:
      check.type === 'TEXT_INPUT'
        ? undefined
        : {
            create: check.options.map((option, i) => ({
              id: id(key + '/option/' + i),
              option,
              position: i + 1,
              isValid: check.correct.includes(i),
            })),
          },
    tags: { connectOrCreate: { where: { name: topic }, create: { name: topic } } },
  };
}

async function seedCourse(
  tx: Tx,
  d: Direction,
  key: string,
  name: string,
  status: CourseStatus,
  description: string,
  modules = d.modules,
) {
  const courseId = id('course/' + key);
  if (
    await tx.course.findUnique({
      where: { id: courseId },
      select: { id: true },
    })
  )
    return;
  await tx.course.create({
    data: {
      id: courseId,
      authorId: id('user/author'),
      name,
      description,
      status,
      publishedAt: status === 'PUBLISHED' ? new Date() : null,
      submittedAt: [
        'PUBLISHED',
        'PENDING_REVIEW',
        'CHANGES_REQUESTED',
      ].includes(status)
        ? new Date()
        : null,
      reviewComment:
        status === 'CHANGES_REQUESTED'
          ? 'Добавьте разбор второго примера: как меняется медиана при чётном числе наблюдений?'
          : null,
      modules: {
        create: modules.map((m, mi) => ({
          name: m.name,
          position: mi + 1,
          lessons: {
            create: m.topics.map((t, li) => {
              const lessonKey = key + '/' + t.key;
              return {
                id: id(lessonKey + '/lesson'),
                position: li + 1,
                name: t.lesson,
                description: t.outcome,
                lessonBlocks: {
                  create: [
                    {
                      id: id(lessonKey + '/theory'),
                      type: 'TEXT' as const,
                      content: t.theory,
                      position: 1,
                    },
                    ...t.checks.map((check, i) => {
                      const exKey = lessonKey + '/q' + i;
                      return {
                        id: id(exKey + '/block'),
                        type: 'EXERCISE' as const,
                        position: i + 2,
                        exercise: { create: exerciseData(exKey, check, t.skill) },
                      };
                    }),
                  ],
                },
              };
            }),
          },
        })),
      },
    },
  });
}

async function removeRetired(tx: Tx) {
  const retired = ['photo', 'sky'];
  await tx.course.deleteMany({
    where: {
      id: { in: [...retired, 'photo-lab'].map((key) => id('course/' + key)) },
    },
  });
}

async function seedProgress(tx: Tx) {
  const userId = id('user/student');
  const passed = [
    {
      key: 'cpp/values/q0',
      answer: { option_id: id('cpp/values/q0/option/2') },
    },
    { key: 'cpp/values/q1', answer: { text: '3' } },
    {
      key: 'cpp/branch/q0',
      answer: {
        option_ids: [
          id('cpp/branch/q0/option/1'),
          id('cpp/branch/q0/option/2'),
        ],
      },
    },
  ];
  for (const [i, row] of passed.entries()) {
    await tx.attempt.create({
      data: {
        id: id('attempt/' + row.key),
        userId,
        exerciseId: id(row.key + '/exercise'),
        status: 'PASSED',
        answer: row.answer,
        createdAt: new Date(Date.now() - (4 - i) * 60_000),
      },
    });
  }
  await tx.attempt.create({
    data: {
      id: id('attempt/branch-retry'),
      userId,
      exerciseId: id('cpp/branch/q1/exercise'),
      status: 'FAILED',
      answer: { text: '<' },
    },
  });
  await tx.lessonBlockProgress.createMany({
    data: [
      'cpp/values/theory',
      'cpp/branch/theory',
      ...passed.map((p) => p.key + '/block'),
    ].map((key) => ({ userId, blockId: id(key) })),
  });
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Для сида требуется DATABASE_URL');
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname))
    throw new Error(
      'Демосид с тестовыми аккаунтами предназначен для локальной базы.',
    );
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });
  const accounts = await Promise.all(
    profiles.map(async (p) => {
      const password = randomBytes(12).toString('base64url');
      return {
        ...p,
        password,
        passwordHash: await hash(password),
        email: p.slug + '@codeck.example.test',
      };
    }),
  );
  try {
    const created = await db.$transaction(
      async (tx) => {
        const added = new Set<string>();
        for (const a of accounts) {
          const userId = id('user/' + a.slug);
          const existing = await tx.user.findUnique({
            where: { id: userId },
            select: { id: true },
          });
          if (!existing) {
            await tx.user.create({
              data: {
                id: userId,
                name: a.name,
                role: a.role,
                email: a.email,
                passwordHash: a.passwordHash,
              },
            });
            added.add(a.slug);
          }
        }
        await removeRetired(tx);
        for (const d of directions) {
          await seedCourse(tx, d, d.key, d.course, 'PUBLISHED', d.description);
        }
        const [cpp, stats] = directions;
        await seedCourse(
          tx,
          cpp,
          'cpp-lab',
          'Практикум C++: журнал температур',
          'DRAFT',
          'Рабочая программа практикума по обработке температур.',
          [cpp.modules[1]],
        );
        await seedCourse(
          tx,
          cpp,
          'cpp-branch-lab',
          'Ветвления в C++: короткий практикум',
          'PENDING_REVIEW',
          'Три задачи на условия: от одного if до проверки диапазона.',
          [{ name: 'Условия', topics: [cpp.modules[0].topics[1]] }],
        );
        await seedCourse(
          tx,
          stats,
          'stats-lab',
          'Медиана в отчёте аналитика',
          'CHANGES_REQUESTED',
          'Урок для доработки по замечанию методиста.',
          [{ name: 'Разбор выборки', topics: [stats.modules[0].topics[1]] }],
        );
        if (added.has('student')) await seedProgress(tx);
        return added;
      },
      { timeout: 90_000 },
    );
    for (const a of accounts)
      console.log(
        a.role +
          ' ' +
          a.email +
          ' · ' +
          (created.has(a.slug)
            ? 'пароль: ' + a.password
            : 'существующий пароль сохранён'),
      );
  } finally {
    await db.$disconnect();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
