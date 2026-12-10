import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ExerciseService } from '../exercise/exercise.service.js';
import { learnableCourse } from '../course/learner-access.js';
import { TagStatService } from '../learning/tag-stat.service.js';
import { ActivityService } from '../learning/activity.service.js';
import { ReviewExerciseDto } from './dto/review-exercise.dto.js';
import { ReviewCardDto } from './dto/review-card.dto.js';

const normalize = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase()
    .replace(/^<\s*\/?\s*/, '')
    .replace(/\s*\/?\s*>$/, '')
    .replace(/\(\s*\)$/, '')
    .replace(/\s+/g, ' ');

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exercises: ExerciseService,
    private readonly tagStats: TagStatService,
    private readonly activity: ActivityService,
  ) {}

  private dueWhere(userId: string, now = new Date()) {
    return { userId, mistakes: { gt: 0 }, dueAt: { lte: now } };
  }

  async due(userId: string, limit: number) {
    const take = Math.min(20, Math.max(1, limit));
    const stats = await this.prisma.tagStat.findMany({
      where: this.dueWhere(userId),
      orderBy: [{ mistakes: 'desc' }, { dueAt: 'asc' }],
      take,
      select: { mistakes: true, dueAt: true, tag: { select: { id: true, name: true } } },
    });
    const used = new Set<string>();
    const items = [];
    for (const stat of stats) {
      const [exercises, cards] = await Promise.all([
        this.prisma.exercise.findMany({
          where: {
            tags: { some: { id: stat.tag.id } },
            lessonBlock: { lesson: { module: { course: learnableCourse(userId) } } },
          },
          take: 40,
          select: {
            id: true,
            title: true,
            description: true,
            type: true,
            exerciseOptions: {
              orderBy: { position: 'asc' },
              select: { id: true, option: true, position: true },
            },
            lessonBlock: {
              select: {
                lesson: {
                  select: {
                    name: true,
                    module: { select: { course: { select: { id: true, name: true } } } },
                  },
                },
              },
            },
          },
        }),
        this.prisma.card.findMany({
          where: { TagId: { some: { id: stat.tag.id } } },
          take: 40,
          select: { id: true, name: true, content: true, type: true, correctAnswer: true },
        }),
      ]);
      const pool = [
        ...exercises
          .filter((e) => !used.has(e.id))
          .map(({ lessonBlock, ...e }) => ({
            kind: 'exercise' as const,
            id: e.id,
            exercise: {
              ...e,
              lessonName: lessonBlock.lesson.name,
              course: lessonBlock.lesson.module.course,
            },
          })),
        ...cards
          .filter((c) => !used.has(c.id))
          .map(({ correctAnswer, ...c }) => ({
            kind: 'card' as const,
            id: c.id,
            card: {
              ...c,
              answer: c.type === 'THEORY' ? correctAnswer : null,
            },
          })),
      ];
      if (!pool.length) continue;
      const item = pick(pool);
      used.add(item.id);
      items.push({ tag: { ...stat.tag, mistakes: stat.mistakes }, ...item });
    }
    return { items, due: await this.prisma.tagStat.count({ where: this.dueWhere(userId) }) };
  }

  async stats(userId: string) {
    const [due, tracked, weak, next] = await Promise.all([
      this.prisma.tagStat.count({ where: this.dueWhere(userId) }),
      this.prisma.tagStat.count({ where: { userId, mistakes: { gt: 0 } } }),
      this.prisma.tagStat.findMany({
        where: { userId, mistakes: { gt: 0 } },
        orderBy: [{ mistakes: 'desc' }, { dueAt: 'asc' }],
        take: 5,
        select: { mistakes: true, dueAt: true, tag: { select: { id: true, name: true } } },
      }),
      this.prisma.tagStat.findFirst({
        where: { userId, mistakes: { gt: 0 }, dueAt: { gt: new Date() } },
        orderBy: { dueAt: 'asc' },
        select: { dueAt: true },
      }),
    ]);
    return {
      due,
      tracked,
      nextDueAt: next?.dueAt ?? null,
      weak: weak.map(({ tag, ...t }) => ({ ...tag, ...t })),
    };
  }

  async answerExercise(userId: string, exerciseId: string, dto: ReviewExerciseDto) {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id: exerciseId,
        tags: { some: { id: dto.tagId } },
        lessonBlock: { lesson: { module: { course: learnableCourse(userId) } } },
      },
      select: {
        type: true,
        explanation: true,
        acceptedAnswers: true,
        exerciseOptions: { where: { isValid: true }, select: { id: true } },
      },
    });
    if (!exercise) throw new NotFoundException('Задание для повторения не найдено');
    const correct = await this.exercises.checkAnswer(exerciseId, dto.exerciseAnswer);
    const stat = await this.tagStats.review(userId, dto.tagId, correct);
    await this.activity.record(userId);
    return {
      correct,
      explanation: exercise.explanation,
      correctOptionIds:
        exercise.type === 'TEXT_INPUT' ? [] : exercise.exerciseOptions.map((o) => o.id),
      correctAnswer: exercise.type === 'TEXT_INPUT' ? (exercise.acceptedAnswers[0] ?? null) : null,
      stat,
    };
  }

  async answerCard(userId: string, cardId: string, dto: ReviewCardDto) {
    const card = await this.prisma.card.findFirst({
      where: { id: cardId, TagId: { some: { id: dto.tagId } } },
      select: { type: true, correctAnswer: true },
    });
    if (!card) throw new NotFoundException('Карточка для повторения не найдена');
    let correct: boolean;
    if (card.type === 'INPUT') {
      if (!dto.answer) throw new BadRequestException('Введи ответ');
      correct = normalize(dto.answer) === normalize(card.correctAnswer);
    } else {
      if (dto.remembered === undefined)
        throw new BadRequestException('Отметь, вспомнил ли ты ответ');
      correct = dto.remembered;
    }
    const stat = await this.tagStats.review(userId, dto.tagId, correct);
    await this.activity.record(userId);
    return { correct, correctAnswer: card.correctAnswer, stat };
  }
}
