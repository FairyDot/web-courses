import type { Prisma } from '../generated/prisma/client.js';

export const learnableCourse = (userId: string): Prisma.CourseWhereInput => ({
  OR: [
    { status: 'PUBLISHED' },
    { publishedAt: { not: null }, enrollments: { some: { userId } } },
  ],
});
