import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export const shiftDay = (day: string, delta: number) =>
  new Date(Date.parse(day + 'T00:00:00.000Z') + delta * DAY_MS)
    .toISOString()
    .slice(0, 10);

@Injectable()
export class ActivityService {
  private readonly timeZone: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.timeZone = config.get<string>('APP_TIMEZONE') || 'Europe/Moscow';
  }

  today(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: this.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }

  async record(userId: string, tx?: Prisma.TransactionClient) {
    const date = new Date(this.today() + 'T00:00:00.000Z');
    await (tx ?? this.prisma).userActivity.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date },
      update: {},
    });
  }

  async streak(userId: string) {
    const rows = await this.prisma.userActivity.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 400,
      select: { date: true },
    });
    const days = rows.map((r) => r.date.toISOString().slice(0, 10));
    const set = new Set(days);
    const today = this.today();
    let cursor = set.has(today) ? today : shiftDay(today, -1);
    let current = 0;
    while (set.has(cursor)) {
      current += 1;
      cursor = shiftDay(cursor, -1);
    }
    let best = 0;
    let run = 0;
    let previous = '';
    for (const day of [...days].reverse()) {
      run = previous && shiftDay(previous, 1) === day ? run + 1 : 1;
      best = Math.max(best, run);
      previous = day;
    }
    const since = shiftDay(today, -111);
    return {
      current,
      best,
      today,
      days: days.filter((d) => d >= since),
    };
  }
}
