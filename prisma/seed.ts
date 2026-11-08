import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL не задан');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const courseId = '11111111-1111-4111-8111-111111111111';

async function main() {
  const course = await prisma.course.upsert({
    where: { id: courseId },
    update: {},
    create: {
      id: courseId,
      name: 'Основы веб-разработки',

      modules: {
        create: {
          name: 'HTML',
          position: 1,

          lessons: {
            create: {
              name: 'Знакомство с HTML',
              description: 'Изучаем заголовки и абзацы',
              position: 1,

              lessonBlocks: {
                create: [
                  {
                    type: 'TEXT',
                    position: 1,
                    content: [
                      '# Заголовки и абзацы',
                      '',
                      'Тег `<h1>` обозначает заголовок первого уровня.',
                      'Тег `<p>` обозначает абзац.',
                    ].join('\n'),
                  },
                  {
                    type: 'EXERCISE',
                    position: 2,

                    exercise: {
                      create: {
                        title: 'Найди тег абзаца',
                        description: 'Какой тег обозначает абзац?',
                        type: 'SINGLE_CHOICE',
                        hint: 'Название происходит от слова paragraph.',

                        exerciseOptions: {
                          create: [
                            {
                              option: '<h1>',
                              position: 1,
                              isValid: false,
                            },
                            {
                              option: '<p>',
                              position: 2,
                              isValid: true,
                            },
                            {
                              option: '<img>',
                              position: 3,
                              isValid: false,
                            },
                          ],
                        },

                        tags: {
                          connectOrCreate: {
                            where: { name: 'HTML' },
                            create: { name: 'HTML' },
                          },
                        },
                      },
                    },
                  },
                ],
              },
            },
          },
        },
      },
    },
  });

  console.log(`Демонстрационный курс готов: ${course.name}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });