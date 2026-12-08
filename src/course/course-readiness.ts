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

type Course = Prisma.CourseGetPayload<{ include: typeof readinessContent }>;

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
          if (!block.content?.trim()) issues.push(label + 'заполните текст.');
          continue;
        }
        const ex = block.exercise;
        if (!ex || !ex.title.trim() || !ex.description.trim()) {
          issues.push(label + 'заполните задание.');
          continue;
        }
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
