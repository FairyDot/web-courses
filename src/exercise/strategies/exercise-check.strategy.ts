import type { Prisma } from '../../generated/prisma/client.js';
import { Exercise } from '../../generated/prisma/client.js';
import { ExerciseAnswer } from '../interfaces/answer.interface.js';

export interface ExerciseCheckStrategy {
  check(
    exercise: Exercise,
    answer: ExerciseAnswer,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean>;
}
