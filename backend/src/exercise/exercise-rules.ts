import { BadRequestException } from '@nestjs/common';
import { Exercise_Type } from '../generated/prisma/enums.js';

// Варианты и ответы показываются ученику обычным текстом: картинки и ссылки
// в них не работают. Код вроде <p> или <div> разрешён — это нормальный ответ
// в курсе по HTML, — а вот изображения, src= и адреса — нет.
const NOT_TEXT = [
  /<\s*\/?\s*(img|src|picture|svg|video|iframe|a)\b/i,
  /\bsrc\s*=/i,
  /!\[[^\]]*\]\(/,
  /\bhttps?:\/\//i,
  /\bwww\.\S/i,
  /\bdata:image\//i,
];

export function answerTextIssue(text: string): string | undefined {
  if (NOT_TEXT.some((pattern) => pattern.test(text)))
    return 'Ответ может быть только текстом: картинки и ссылки не поддерживаются';
  return undefined;
}

function ensureText(texts: string[]) {
  for (const text of texts) {
    const issue = answerTextIssue(text);
    if (issue) throw new BadRequestException(`${issue}: «${text.slice(0, 60)}»`);
  }
}

export function validateExercise(
  type: Exercise_Type,
  acceptedAnswers: string[],
) {
  if (!Object.values(Exercise_Type).includes(type)) {
    throw new BadRequestException('Проверка кода пока не поддерживается');
  }
  if (type === Exercise_Type.TEXT_INPUT && !acceptedAnswers.length) {
    throw new BadRequestException('Укажите хотя бы один допустимый ответ');
  }
  if (type !== Exercise_Type.TEXT_INPUT && acceptedAnswers.length) {
    throw new BadRequestException(
      'Текстовые ответы доступны только для TEXT_INPUT',
    );
  }
  ensureText(acceptedAnswers);
}

export function validateOptions(
  type: Exercise_Type,
  options: { isValid: boolean; position: number; option: string }[],
) {
  if (
    type !== Exercise_Type.SINGLE_CHOICE &&
    type !== Exercise_Type.MULTIPLE_CHOICE
  ) {
    throw new BadRequestException(
      'Варианты доступны только для заданий с выбором',
    );
  }
  if (options.length > 10) {
    throw new BadRequestException('Укажите не более 10 вариантов ответа');
  }
  if (options.length < 2) {
    throw new BadRequestException('Укажите хотя бы два варианта ответа');
  }
  if (
    new Set(options.map((option) => option.position)).size !== options.length
  ) {
    throw new BadRequestException('Позиции вариантов не должны повторяться');
  }
  ensureText(options.map((option) => option.option));
  const correctCount = options.filter((option) => option.isValid).length;
  if (type === Exercise_Type.SINGLE_CHOICE && correctCount !== 1) {
    throw new BadRequestException(
      'Для SINGLE_CHOICE нужен ровно один правильный вариант',
    );
  }
  if (type === Exercise_Type.MULTIPLE_CHOICE && correctCount < 1) {
    throw new BadRequestException(
      'Для MULTIPLE_CHOICE нужен хотя бы один правильный вариант',
    );
  }
}
