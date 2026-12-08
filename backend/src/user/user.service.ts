import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async progress(userId: string) {
    const courses = await this.prisma.course.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        modules: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            name: true,
            lessons: {
              orderBy: { position: 'asc' },
              select: {
                id: true,
                name: true,
                lessonBlocks: {
                  select: {
                    id: true,
                    _count: {
                      select: { lessonBlockProgress: { where: { userId } } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    return courses.map((course) => ({
      ...course,
      modules: course.modules.map((module) => ({
        ...module,
        lessons: module.lessons.map(({ lessonBlocks, ...lesson }) => ({
          ...lesson,
          total: lessonBlocks.length,
          completedIds: lessonBlocks
            .filter((block) => block._count.lessonBlockProgress > 0)
            .map((block) => block.id),
        })),
      })),
    }));
  }
}
