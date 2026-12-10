import { Prisma } from '../generated/prisma/client.js';

export const courseReviewSelect = {
  id: true,
  name: true,
  description: true,
  status: true,
  modules: {
    orderBy: { position: 'asc' },
    select: {
      id: true,
      name: true,
      position: true,
      lessons: {
        orderBy: { position: 'asc' },
        select: {
          id: true,
          name: true,
          description: true,
          position: true,
          lessonBlocks: {
            orderBy: { position: 'asc' },
            select: {
              id: true,
              type: true,
              content: true,
              position: true,
              exercise: {
                select: {
                  id: true,
                  title: true,
                  description: true,
                  type: true,
                  explanation: true,
                  hint: true,
                  acceptedAnswers: true,
                  exerciseOptions: {
                    orderBy: { position: 'asc' },
                    select: {
                      id: true,
                      option: true,
                      position: true,
                      isValid: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
} as const satisfies Prisma.CourseSelect;

export type ReviewCourse = Prisma.CourseGetPayload<{
  select: typeof courseReviewSelect;
}>;
