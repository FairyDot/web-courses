import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ExerciseAnswer } from './interfaces/answer.interface.js';

@Injectable()
export class ExerciseService {
  constructor(private readonly prisma: PrismaService) {}

  async getExerciseById(id: string) {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        hint: true,
        exerciseOptions: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            option: true,
            position: true,
          },
        },
        tags: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!exercise) throw new NotFoundException('Задание не найдено');
    return exercise;
  }

  async checkAnswer(id: string, answer: ExerciseAnswer): Promise<boolean> {
    const exercise = await this.prisma.exercise.findUnique({ where: { id } });
    if (!exercise) throw new NotFoundException('Задание не найдено');
    if (exercise.type === 'SINGLE_CHOICE') {
      if (!answer.option_id || answer.option_ids || answer.text) {
        throw new BadRequestException('Необходимо выбрать вариант ответа');
      }
      const selectedOption = await this.prisma.exerciseOption.findFirst({
        where: { id: answer.option_id, exerciseId: id },
        select: {
          id: true,
          isValid: true,
        },
      });
      if (!selectedOption)
        throw new BadRequestException(
          'Вариант ответа не найден или не принадлежит заданию',
        );
      return selectedOption.isValid;
    }
    if (exercise.type === 'MULTIPLE_CHOICE') {
      if (!answer.option_ids || answer.option_ids.length === 0 || answer.option_id || answer.text) {
        throw new BadRequestException('Выберите вариант ответа');
      }
      const selectedOptions = await this.prisma.exerciseOption.findMany({
        where: { exerciseId: exercise.id, id: { in: answer.option_ids } },
        select: { id: true },
      });
      const correctOptions = await this.prisma.exerciseOption.findMany({
        where: { exerciseId: exercise.id, isValid: true },
        select: { id: true },
      });
      const correctIds = new Set(correctOptions.map((option) => option.id));
      if (selectedOptions.length !== answer.option_ids.length) {
        throw new BadRequestException(
          'Ответ содержит неизвестные или повторяющиеся варианты',
        );
      }
      return (
        selectedOptions.length === correctOptions.length &&
        selectedOptions.every((option) => correctIds.has(option.id))
      );
    }
    if (exercise.type === 'TEXT_INPUT') {
      if (!answer.text || answer.option_id || answer.option_ids)
        throw new BadRequestException('Строка ответа не должна быть пустой');
      return exercise.acceptedAnswers.some(
        (correctAnswer) =>
          correctAnswer.trim().toLocaleLowerCase() ===
          answer.text?.trim().toLocaleLowerCase(),
      );
    }
    throw new BadRequestException('Данный тип заданий еще не поддерживается');
  }
}
