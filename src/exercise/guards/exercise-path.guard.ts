import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
  ParseUUIDPipe,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class ExercisePathGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const { params } = context
      .switchToHttp()
      .getRequest<{ params: Record<string, string> }>();
    const pipe = new ParseUUIDPipe();
    for (const [key, value] of Object.entries(params)) {
      await pipe.transform(value, { type: 'param', data: key });
    }
    const block = await this.prisma.lessonBlock.findFirst({
      where: {
        id: params.lessonBlockId,
        lesson: {
          id: params.lessonId,
          module: { id: params.moduleId, courseId: params.courseId },
        },
      },
      select: { exercise: { select: { id: true } } },
    });
    if (!block) throw new NotFoundException('Блок не найден');
    const exerciseId = params.exerciseId ?? params.id;
    if (exerciseId && block.exercise?.id !== exerciseId) {
      throw new NotFoundException('Задание не найдено');
    }
    return true;
  }
}
