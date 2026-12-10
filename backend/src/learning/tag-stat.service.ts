import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const RETRY_DELAY = 10 * MINUTE;

export function nextReview(streak: number, mistakes: number, now = Date.now()) {
  const raw = (DAY * 2 ** Math.max(0, streak - 1)) / (1 + mistakes);
  return new Date(now + Math.min(60 * DAY, Math.max(HOUR, raw)));
}

@Injectable()
export class TagStatService {
  constructor(private readonly prisma: PrismaService) {}

  async recordMistake(
    tx: Prisma.TransactionClient,
    userId: string,
    tagIds: string[],
  ) {
    const now = new Date();
    const dueAt = new Date(now.getTime() + RETRY_DELAY);
    for (const tagId of tagIds) {
      await tx.tagStat.upsert({
        where: { userId_tagId: { userId, tagId } },
        create: { userId, tagId, mistakes: 1, lastMistakeAt: now, dueAt },
        update: {
          mistakes: { increment: 1 },
          streak: 0,
          lastMistakeAt: now,
          dueAt,
        },
      });
    }
  }

  async review(userId: string, tagId: string, correct: boolean) {
    const now = new Date();
    const stat = await this.prisma.tagStat.findUnique({
      where: { userId_tagId: { userId, tagId } },
    });
    const mistakes = stat?.mistakes ?? 0;
    const streak = stat?.streak ?? 0;
    const data = correct
      ? {
          mistakes: Math.max(0, mistakes - 1),
          streak: streak + 1,
          lastReviewAt: now,
          dueAt: nextReview(streak + 1, Math.max(0, mistakes - 1), now.getTime()),
        }
      : {
          mistakes: mistakes + 1,
          streak: 0,
          lastReviewAt: now,
          lastMistakeAt: now,
          dueAt: new Date(now.getTime() + RETRY_DELAY),
        };
    return this.prisma.tagStat.upsert({
      where: { userId_tagId: { userId, tagId } },
      create: { userId, tagId, ...data },
      update: data,
      select: { mistakes: true, streak: true, dueAt: true },
    });
  }
}
