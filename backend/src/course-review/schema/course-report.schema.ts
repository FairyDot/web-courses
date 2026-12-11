import { z } from 'zod';

export const ExerciseOptionsSchema = z.object({
  id: z.string(),
  option: z.string(),
  position: z.int(),
  isValid: z.boolean(),
});
export const ExerciseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  type: z.enum(['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT_INPUT']),
  explanation: z.string().nullish(),
  hint: z.string().nullish(),
  acceptedAnswers: z.array(z.string()),
  exerciseOptions: z.array(ExerciseOptionsSchema).default([]),
});
export const LessonBlockSchema = z.object({
  id: z.string(),
  type: z.enum(['TEXT', 'EXERCISE']),
  content: z.string().nullable(),
  position: z.int(),
  exercise: ExerciseSchema.nullable(),
});
export const LessonSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.int(),
  description: z.string(),
  lessonBlocks: z.array(LessonBlockSchema),
});
export const ModuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.int(),
  lessons: z.array(LessonSchema),
});
export const CourseSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'PENDING_REVIEW', 'CHANGES_REQUESTED']),
  modules: z.array(ModuleSchema),
});
export type CourseDto = z.infer<typeof CourseSchema>;
export type ModuleDto = z.infer<typeof ModuleSchema>;
export type LessonDto = z.infer<typeof LessonSchema>;

export const ReportSchema = z.object({
  entityType: z.enum([
    'course',
    'module',
    'lesson',
    'lessonBlock',
    'exercise',
    'exerciseOption',
  ]),
  entityId: z.string().describe('ID проблемного элемента из переданного JSON'),
  severity: z.enum(['critical', 'warning']),
  category: z.enum([
    'meaningless_text',
    'placeholder',
    'factual_error',
    'incorrect_exercise',
    'topic_mismatch',
    'clarity',
    'not_it',
  ]),
  // GigaChat иногда забывает reason. Без значения по умолчанию весь отчёт
  // отбрасывается и курс уходит в черновик, хотя замечание найдено.
  reason: z
    .string()
    .default('Нейросеть не указала причину — проверьте этот элемент.')
    .describe(
      'Конкретное объяснение, почему текст бессмысленный, пустой или не по теме',
    ),
});

export const CourseReportSchema = z.object({
  isValid: z.boolean().describe('true, если нет критических замечаний'),
  score: z
    .number()
    .min(0)
    .max(100)
    .describe('Оценка проверенного материала от 0 до 100'),
  issues: z
    .array(ReportSchema)
    .describe('Список найденных проблем. Пустой, если проблем нет'),
});

export type CourseReportResult = z.infer<typeof CourseReportSchema>;
