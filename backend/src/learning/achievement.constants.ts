import type { AchievementKind } from '../generated/prisma/enums.js';

export const ACHIEVEMENT_ICONS = [
  'card',
  'suit',
  'deck',
  'spark',
  'crown',
  'flame',
  'star',
  'trophy',
  'target',
  'rocket',
] as const;

export const CUSTOM_KINDS = [
  'LESSONS_DONE',
  'NO_MISTAKES_LESSON',
  'PERFECT_COURSE',
] as const satisfies readonly AchievementKind[];

export const THRESHOLD_KINDS: readonly AchievementKind[] = [
  'LESSONS_DONE',
  'PERFECT_COURSE',
  'STREAK',
  'COURSES_DONE',
];

export const DEFAULT_THRESHOLD: Partial<Record<AchievementKind, number>> = {
  LESSONS_DONE: 3,
  PERFECT_COURSE: 3,
};

export const MAX_COURSE_ACHIEVEMENTS = 30;

export type AchievementTemplate = {
  kind: AchievementKind;
  moduleId: string | null;
  threshold: number | null;
  title: string;
  description: string;
  icon: string;
};

const clip = (text: string, max: number) =>
  text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text;

export function courseTemplates(
  courseName: string,
  modules: { id: string; name: string }[],
): AchievementTemplate[] {
  return [
    {
      kind: 'FIRST_LESSON',
      moduleId: null,
      threshold: null,
      title: 'Первая карта',
      description: clip(`Пройди первый урок курса «${courseName}»`, 200),
      icon: 'card',
    },
    ...modules.map((module) => ({
      kind: 'MODULE_DONE' as const,
      moduleId: module.id,
      threshold: null,
      title: clip(`Масть собрана: ${module.name}`, 60),
      description: clip(`Пройди все уроки модуля «${module.name}»`, 200),
      icon: 'suit',
    })),
    {
      kind: 'COURSE_DONE',
      moduleId: null,
      threshold: null,
      title: 'Колода собрана',
      description: clip(`Пройди курс «${courseName}» целиком`, 200),
      icon: 'deck',
    },
    {
      kind: 'NO_MISTAKES_LESSON',
      moduleId: null,
      threshold: null,
      title: 'Чистая раздача',
      description: 'Пройди любой урок курса без единой ошибки',
      icon: 'spark',
    },
    {
      kind: 'PERFECT_COURSE',
      moduleId: null,
      threshold: 3,
      title: 'Мастер колоды',
      description: 'Пройди весь курс, ошибившись не больше 3 раз',
      icon: 'crown',
    },
  ];
}

export const GLOBAL_TEMPLATES: AchievementTemplate[] = [
  { kind: 'STREAK', moduleId: null, threshold: 3, title: 'Три дня подряд', description: 'Занимайся три дня подряд', icon: 'flame' },
  { kind: 'STREAK', moduleId: null, threshold: 7, title: 'Неделя в колоде', description: 'Занимайся семь дней подряд', icon: 'flame' },
  { kind: 'STREAK', moduleId: null, threshold: 30, title: 'Месяц без пропусков', description: 'Занимайся тридцать дней подряд', icon: 'rocket' },
  { kind: 'COURSES_DONE', moduleId: null, threshold: 1, title: 'Первая колода', description: 'Пройди любой курс целиком', icon: 'trophy' },
  { kind: 'COURSES_DONE', moduleId: null, threshold: 3, title: 'Коллекционер', description: 'Пройди три курса целиком', icon: 'star' },
];

const KIND_ORDER: AchievementKind[] = [
  'FIRST_LESSON',
  'LESSONS_DONE',
  'MODULE_DONE',
  'COURSE_DONE',
  'NO_MISTAKES_LESSON',
  'PERFECT_COURSE',
  'STREAK',
  'COURSES_DONE',
];

export const kindOrder = (kind: AchievementKind) => KIND_ORDER.indexOf(kind);
