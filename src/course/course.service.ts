import { Prisma } from '../generated/prisma/client.js';
import { readinessContent, readinessIssues } from './course-readiness.js';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CourseAccessService } from './course-access.service.js';

const courseContent = {
  modules: {
    orderBy: { position: 'asc' },
    include: {
      lessons: {
        orderBy: { position: 'asc' },
        include: {
          lessonBlocks: {
            orderBy: { position: 'asc' },
            include: {
              exercise: {
                include: {
                  exerciseOptions: { orderBy: { position: 'asc' } },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

@Injectable()
export class CourseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: CourseAccessService,
  ) {}
  async create(createCourseDto: CreateCourseDto, userId: string) {
    const { name, description } = createCourseDto;
    const course = await this.prisma.course.create({
      data: { name, authorId: userId, description },
    });
    return course;
  }

  async catalog() {
    const courses = await this.prisma.course.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        modules: { select: { _count: { select: { lessons: true } } } },
      },
    });
    return courses.map(({ id, name, description, modules }) => ({
      id,
      name,
      description,
      moduleCount: modules.length,
      lessonCount: modules.reduce(
        (sum, module) => sum + module._count.lessons,
        0,
      ),
    }));
  }

  async findAll() {
    return await this.prisma.course.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id, status: 'PUBLISHED' },
      include: {
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
              select: { id: true, name: true, position: true },
            },
          },
        },
      },
    });
    if (!course) throw new NotFoundException('Курс не найден');
    return course;
  }

  async update(id: string, updateCourseDto: UpdateCourseDto, userId: string) {
    await this.accessService.ensureEditable(id, userId);
    const { name, description } = updateCourseDto;
    return this.prisma.course.update({
      where: { id },
      data: { name, description },
    });
  }

  async remove(id: string, userId: string) {
    await this.accessService.ensureRemovable(id, userId);
    return this.prisma.course.delete({ where: { id } });
  }

  async getMineCourses(userId: string) {
    const courses = await this.prisma.course.findMany({
      where: { authorId: userId },
      select: {
        id: true,
        name: true,
        status: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
    return courses;
  }

  async getCourseForEditor(courseId: string, userId: string) {
    await this.accessService.ensureAccess(courseId, userId);
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: courseContent,
    });
    if (!course) throw new NotFoundException('Курс не найден');
    return { ...course, readinessIssues: readinessIssues(course) };
  }

  private async changeStatusAfterCheck(
    where: Prisma.CourseWhereUniqueInput,
    data: Prisma.CourseUpdateInput,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const course = await tx.course.findUniqueOrThrow({
          where,
          include: readinessContent,
        });
        const issues = readinessIssues(course);
        if (issues.length) throw new BadRequestException(issues);
        return tx.course.update({ where, data });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async submitForReview(courseId: string, userId: string) {
    await this.accessService.ensureAccess(courseId, userId);
    return this.changeStatusAfterCheck(
      {
        id: courseId,
        status: { in: ['DRAFT', 'CHANGES_REQUESTED'] },
      },
      {
        status: 'PENDING_REVIEW',
        submittedAt: new Date(),
        reviewComment: null,
      },
    );
  }

  async approveCourse(courseId: string) {
    return this.changeStatusAfterCheck(
      { id: courseId, status: 'PENDING_REVIEW' },
      { status: 'PUBLISHED' },
    );
  }

  async getAllCourses() {
    return this.prisma.course.findMany({
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        status: true,
        updatedAt: true,
        authorId: true,
        user: { select: { name: true } },
      },
    });
  }

  async unpublish(courseId: string) {
    return this.prisma.course.update({
      where: { id: courseId, status: 'PUBLISHED' },
      data: { status: 'DRAFT', reviewComment: null },
    });
  }

  async getReviewsList() {
    const courses = await this.prisma.course.findMany({
      where: { status: 'PENDING_REVIEW' },
      orderBy: [{ submittedAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        name: true,
        authorId: true,
        submittedAt: true,
        user: { select: { name: true } },
      },
    });
    return courses;
  }

  async getReview(courseId: string) {
    const course = await this.prisma.course.findUniqueOrThrow({
      where: { id: courseId, status: 'PENDING_REVIEW' },
      include: courseContent,
    });
    return { ...course, readinessIssues: readinessIssues(course) };
  }

  async requestChanges(courseId: string, reviewComment: string) {
    return await this.prisma.course.update({
      where: { id: courseId, status: 'PENDING_REVIEW' },
      data: {
        reviewComment: reviewComment.trim(),
        status: 'CHANGES_REQUESTED',
      },
    });
  }
}
