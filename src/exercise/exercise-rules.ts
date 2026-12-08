import { BadRequestException } from '@nestjs/common';
import { Exercise_Type } from '../generated/prisma/enums.js';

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
}

export function validateOptions(
  type: Exercise_Type,
  options: { isValid: boolean; position: number }[],
) {
  if (
    type !== Exercise_Type.SINGLE_CHOICE &&
    type !== Exercise_Type.MULTIPLE_CHOICE
  ) {
    throw new BadRequestException(
      'Варианты доступны только для заданий с выбором',
    );
  }
  if (options.length > 32) throw new BadRequestException('У задания может быть не более 32 вариантов ответа');
  if (options.length < 2) {
    throw new BadRequestException('Укажите хотя бы два варианта ответа');
  }
  if (
    new Set(options.map((option) => option.position)).size !== options.length
  ) {
    throw new BadRequestException('Позиции вариантов не должны повторяться');
  }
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
