import { fromMarkdown } from 'mdast-util-from-markdown';
import { Prisma } from '../generated/prisma/client.js';
import {
  validateExercise,
  validateOptions,
} from '../exercise/exercise-rules.js';
import { BadRequestException } from '@nestjs/common';

export const readinessContent = {
  modules: {
    orderBy: { position: 'asc' },
    select: {
      name: true,
      lessons: {
        orderBy: { position: 'asc' },
        select: {
          name: true,
          lessonBlocks: {
            orderBy: { position: 'asc' },
            select: {
              type: true,
              position: true,
              content: true,
              exercise: {
                select: {
                  title: true,
                  description: true,
                  type: true,
                  acceptedAnswers: true,
                  exerciseOptions: {
                    select: { position: true, isValid: true, option: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
} as const satisfies Prisma.CourseInclude;

type Course = Pick<
  Prisma.CourseGetPayload<{ include: typeof readinessContent }>,
  'name' | 'description' | 'modules'
>;

// Заголовки и служебная разметка не заменяют объяснение в отдельном шаге.
type MarkdownNode = {
  type: string;
  value?: string;
  url?: string;
  identifier?: string;
  children?: MarkdownNode[];
};

function theoryText(node: MarkdownNode): string {
  if (node.type === 'heading' || node.type === 'html') return '';
  if (node.type === 'text' || node.type === 'inlineCode')
    return node.value ?? '';
  if (node.type === 'code') return (node.value ?? '') + '\n';

  const text = node.children?.map(theoryText).join('') ?? '';
  return node.type === 'paragraph' ? text + '\n' : text;
}

const wordSegmenter = new Intl.Segmenter('ru', { granularity: 'word' });

function wordsOf(text: string) {
  const words: string[] = [];
  for (const segment of wordSegmenter.segment(text)) {
    if (segment.isWordLike) words.push(segment.segment.toLowerCase());
  }
  return words;
}

// title — название урока. Шаг, который только повторяет его другими
// словами из того же названия, считается заглушкой.
export function theoryIssue(
  content: string | null,
  title?: string,
): string | undefined {
  if (!content?.trim()) return 'заполните текст.';

  const words = wordsOf(theoryText(fromMarkdown(content)));
  if (words.length === 0)
    return 'добавьте учебное объяснение: заголовков и оформления недостаточно.';
  if (words.length === 1)
    return 'теория содержит только одно слово: добавьте учебное объяснение.';

  const titleWords = new Set(wordsOf(title ?? ''));
  if (titleWords.size && words.every((word) => titleWords.has(word)))
    return 'текст только повторяет название урока: добавьте учебное объяснение.';

  return undefined;
}

// Картинки — только свои, из frontend/public/illustrations: чужие адреса
// ломаются, их можно подменить после проверки, а сервер-источник видит
// IP учеников. То же правило при отрисовке — frontend/src/deck/markdown.jsx.
const OWN_IMAGE = /^\/illustrations\/(?!.*\.\.)/;

export function imageIssue(content: string | null): string | undefined {
  if (!content?.trim()) return undefined;
  const urls: string[] = [];
  const references = new Set<string>();
  const definitions = new Map<string, string>();
  const walk = (node: MarkdownNode) => {
    if (node.type === 'image') urls.push(node.url ?? '');
    if (node.type === 'imageReference' && node.identifier)
      references.add(node.identifier);
    if (node.type === 'definition' && node.identifier)
      definitions.set(node.identifier, node.url ?? '');
    node.children?.forEach(walk);
  };
  walk(fromMarkdown(content));
  for (const id of references) urls.push(definitions.get(id) ?? '');
  if (urls.some((url) => !OWN_IMAGE.test(url)))
    return 'картинки с других сайтов не поддерживаются, загрузка своих появится позже — уберите картинку.';
  return undefined;
}

export function readinessIssues(course: Course) {
  const issues: string[] = [];
  if (!course.name.trim() || !course.description.trim())
    issues.push('Заполните название и описание курса.');
  if (!course.modules.length)
    issues.push('Добавьте в программу хотя бы один модуль.');
  for (const module of course.modules) {
    if (!module.lessons.length)
      issues.push('В модуле «' + module.name + '» нет уроков.');
    for (const lesson of module.lessons) {
      const where = 'Модуль «' + module.name + '», урок «' + lesson.name + '»';
      if (!lesson.lessonBlocks.length)
        issues.push(where + ' — добавьте материал или задание.');
      for (const block of lesson.lessonBlocks) {
        const label = where + ', блок ' + block.position + ' — ';
        if (block.type === 'TEXT') {
          const issue = theoryIssue(block.content, lesson.name);
          if (issue) issues.push(label + issue);
          const image = imageIssue(block.content);
          if (image) issues.push(label + image);
          continue;
        }
        const ex = block.exercise;
        if (!ex || !ex.title.trim() || !ex.description.trim()) {
          issues.push(label + 'заполните задание.');
          continue;
        }
        const image = imageIssue(ex.description);
        if (image) issues.push(label + 'вопрос: ' + image);
        try {
          validateExercise(ex.type, ex.acceptedAnswers);
          if (ex.type === 'TEXT_INPUT') {
            if (ex.acceptedAnswers.some((a) => !a.trim()))
              issues.push(label + 'пустой эталонный ответ.');
          } else {
            validateOptions(ex.type, ex.exerciseOptions);
            if (ex.exerciseOptions.some((o) => !o.option.trim()))
              issues.push(label + 'пустой вариант ответа.');
          }
        } catch (e) {
          if (!(e instanceof BadRequestException)) throw e;
          issues.push(label + e.message);
        }
      }
    }
  }
  return issues;
}
