import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CourseAccessService } from '../course/course-access.service.js';
import { CreateLessonBlockDto } from './dto/create-lesson-block.dto.js';
import { UpdateLessonBlockDto } from './dto/update-lesson-block.dto.js';
import { LessonBlockType } from '../generated/prisma/enums.js';
import { Prisma } from '../generated/prisma/client.js';
import { learnableCourse } from '../course/learner-access.js';

@Injectable()
export class LessonBlockService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: CourseAccessService,
  ) {}

  private async getLesson(
    courseId: string,
    moduleId: string,
    lessonId: string,
  ) {
    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, moduleId, module: { courseId } },
    });
    if (!lesson) throw new NotFoundException('Урок не найден');
    return lesson;
  }

  private validate(type: LessonBlockType, content?: string | null) {
    if (type === LessonBlockType.TEXT && !content?.trim()) {
      throw new BadRequestException('Текстовый блок не может быть пустым');
    }
    if (type === LessonBlockType.EXERCISE && content?.trim()) {
      throw new BadRequestException(
        'Содержимое задания задаётся через Exercise',
      );
    }
  }

  async create(
    courseId: string,
    moduleId: string,
    lessonId: string,
    userId: string,
    dto: CreateLessonBlockDto,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    await this.getLesson(courseId, moduleId, lessonId);
    this.validate(dto.type, dto.content);
    return this.prisma.lessonBlock.create({
      data: {
        lessonId,
        type: dto.type,
        position: dto.position,
        content: dto.content,
      },
    });
  }

  async findAll(
    courseId: string,
    moduleId: string,
    lessonId: string,
    userId: string,
  ) {
    await this.getLesson(courseId, moduleId, lessonId);
    const blocks = await this.prisma.lessonBlock.findMany({
      where: { lessonId, lesson: { module: { course: learnableCourse(userId) } } },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      include: {
        exercise: { select: { id: true } },
        lessonBlockProgress: { where: { userId }, select: { id: true } },
      },
    });
    return blocks.map(({ lessonBlockProgress, ...block }) => ({
      ...block,
      isCompleted: lessonBlockProgress.length > 0,
    }));
  }

  async findOne(
    courseId: string,
    moduleId: string,
    lessonId: string,
    id: string,
    userId: string,
  ) {
    const block = await this.prisma.lessonBlock.findFirst({
      where: { id, lessonId, lesson: { moduleId, module: { courseId, course: learnableCourse(userId) } } },
      include: {
        exercise: { select: { id: true } },
        lessonBlockProgress: { where: { userId }, select: { id: true } },
      },
    });
    if (!block) throw new NotFoundException('Блок не найден');
    const { lessonBlockProgress, ...data } = block;
    return { ...data, isCompleted: lessonBlockProgress.length > 0 };
  }

  async update(
    courseId: string,
    moduleId: string,
    lessonId: string,
    id: string,
    userId: string,
    dto: UpdateLessonBlockDto,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.$transaction(
      async (tx) => {
        const where = {
          id,
          lessonId,
          lesson: { moduleId, module: { courseId } },
        };
        const block = await tx.lessonBlock.findFirst({
          where,
          include: { exercise: true },
        });
        if (!block) throw new NotFoundException('Блок не найден');
        const type = dto.type ?? block.type;
        const content = dto.content === undefined ? block.content : dto.content;
        if (type !== block.type && block.exercise) {
          throw new ConflictException(
            'Сначала удалите блок с заданием и создайте новый',
          );
        }
        this.validate(type, content);
        if (type !== block.type || content !== block.content) {
          await tx.lessonBlockProgress.deleteMany({ where: { blockId: id } });
        }
        return tx.lessonBlock.update({
          where,
          data: { type, content, position: dto.position },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async delete(
    courseId: string,
    moduleId: string,
    lessonId: string,
    id: string,
    userId: string,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.lessonBlock.delete({
      where: { id, lessonId, lesson: { moduleId, module: { courseId } } },
    });
  }
}
