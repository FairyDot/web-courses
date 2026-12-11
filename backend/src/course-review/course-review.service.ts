import {
  BadGatewayException,
  Injectable,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common';
import { z } from 'zod';
import { theoryIssue } from '../course/course-readiness.js';
import { GigaChatService } from './gigachat.service.js';
import { COURSE_REVIEW_PROMPT } from './course-review.prompt.js';
import { COURSE_TOPIC_PROMPT } from './course-topic.prompt.js';
import { COURSE_ANSWERS_PROMPT } from './course-answers.prompt.js';
import {
  CourseSchema,
  CourseReportSchema,
  type CourseDto,
  type CourseReportResult,
} from './schema/course-report.schema.js';

type Scope =
  'course' | 'module' | 'lesson' | 'lessonBlock' | 'fragment' | 'summary';
interface ReviewUnit {
  scope: Scope;
  context: Record<string, unknown>;
  material: unknown;
}
export interface PreparedCoursePart {
  message: string;
  inputTokens: number;
}
const PartReportSchema = CourseReportSchema.extend({
  summary: z.string().min(1).max(6000),
});
type PartReport = z.infer<typeof PartReportSchema>;
// Вердикт строкой, а не полем isIt: с ключом isIt GigaChat иногда отвечал
// {"is": true}, и ответ не проходил схему.
const TopicSchema = z.object({
  verdict: z.enum(['IT', 'NOT_IT']),
  reason: z.string().default(''),
});
// Модель отвечает случайно, поэтому один кривой ответ не должен
// отправлять курс обратно в черновик: спрашиваем ещё раз.
const TOPIC_ATTEMPTS = 2;

const AnswerCheckSchema = z.object({
  exercises: z.array(
    z.object({
      id: z.string(),
      // Для MULTIPLE_CHOICE модель часто отдаёт решение массивом вариантов.
      solution: z
        .union([z.string(), z.array(z.string())])
        .nullish()
        .transform((value) => (Array.isArray(value) ? value.join('; ') : (value ?? ''))),
      correct: z.union([
        z.boolean(),
        z.enum(['true', 'false']).transform((value) => value === 'true'),
      ]),
      reason: z
        .string()
        .nullish()
        .transform((value) => value ?? ''),
    }),
  ),
});
const ANSWER_ATTEMPTS = 2;
// Низкая температура: модель должна решать задание одинаково от раза к разу.
const ANSWER_TEMPERATURE = 0.1;
// Теория нужна как контекст к заданиям, целиком урок не нужен.
const ANSWER_MATERIAL_LIMIT = 6000;
// Оценка курса, в котором нашлись неверные ответы, не выше этой.
const WRONG_ANSWER_SCORE = 50;

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Короткая выжимка курса для проверки темы: названия, описания и начало
// каждого шага. Целиком курс не нужен — хватает, чтобы понять, чему он учит.
function topicDigest(course: CourseDto) {
  const cut = (text: string | null | undefined, size: number) =>
    (text ?? '').replace(/\s+/g, ' ').trim().slice(0, size);
  return {
    name: course.name,
    description: cut(course.description, 600),
    modules: course.modules.map((module) => ({
      name: module.name,
      lessons: module.lessons.map((lesson) => ({
        name: lesson.name,
        description: cut(lesson.description, 200),
        steps: lesson.lessonBlocks.map((block) =>
          block.exercise
            ? cut(block.exercise.title + ': ' + block.exercise.description, 200)
            : cut(block.content, 200),
        ),
      })),
    })),
  };
}

@Injectable()
export class CourseReviewService {
  private readonly logger = new Logger(CourseReviewService.name);

  constructor(private readonly gigaChat: GigaChatService) {}

  async reviewCourse(input: CourseDto): Promise<CourseReportResult> {
    const course = CourseSchema.parse(input);
    // Та же проверка, что в редакторе и перед отправкой на модерацию.
    // Защищает также фоновые задания, начатые до обновления приложения.
    const theoryIssues: CourseReportResult['issues'] = [];
    for (const module of course.modules) {
      for (const lesson of module.lessons) {
        for (const block of lesson.lessonBlocks) {
          if (block.type !== 'TEXT') continue;
          const reason = theoryIssue(block.content, lesson.name);
          if (reason) {
            theoryIssues.push({
              entityType: 'lessonBlock',
              entityId: block.id,
              category: 'placeholder',
              severity: 'critical',
              reason: `Урок «${lesson.name}», блок ${block.position}: ${reason}`,
            });
          }
        }
      }
    }
    if (theoryIssues.length) {
      return { isValid: false, score: 0, issues: theoryIssues };
    }

    const topic = await this.checkTopic(course);
    if (!topic.isIt) {
      return {
        isValid: false,
        score: 0,
        issues: [
          {
            entityType: 'course',
            entityId: course.id,
            category: 'not_it',
            severity: 'critical',
            reason: `Курс не по IT: ${topic.reason || 'платформа публикует только курсы по информационным технологиям.'}`,
          },
        ],
      };
    }

    const answerIssues = await this.checkAnswers(course);

    const allowedEntities = this.entityKeys(course);
    const promptTokens = await this.gigaChat.countTokens([
      COURSE_REVIEW_PROMPT,
    ]);
    const availableTokens =
      this.gigaChat.contextTokens -
      this.gigaChat.responseTokens -
      this.gigaChat.tokenMargin;

    if (promptTokens >= availableTokens) {
      throw new PayloadTooLargeException(
        'Промпт и резерв ответа превышают бюджет контекста',
      );
    }

    const parts = await this.prepareParts(
      course,
      promptTokens,
      availableTokens,
    );
    const reports: PartReport[] = [];
    let summaries: string[] = [];

    for (const part of parts) {
      const report = await this.reviewPart(part.message, allowedEntities);
      reports.push(report);
      summaries.push(report.summary);
    }

    while (summaries.length > 1) {
      const message = JSON.stringify({
        scope: 'summary',
        context: { courseId: course.id },
        material: summaries,
      });
      const size = promptTokens + (await this.gigaChat.countTokens([message]));
      if (size <= availableTokens) {
        reports.push(await this.reviewPart(message, allowedEntities));
        break;
      }

      const summaryParts: PreparedCoursePart[] = [];
      await this.appendUnit(
        {
          scope: 'summary',
          context: { courseId: course.id },
          material: summaries,
        },
        promptTokens,
        availableTokens,
        summaryParts,
      );
      const next: string[] = [];
      for (const part of summaryParts) {
        const report = await this.reviewPart(part.message, allowedEntities);
        reports.push(report);
        next.push(report.summary);
      }

      const nextMessage = JSON.stringify({
        scope: 'summary',
        context: { courseId: course.id },
        material: next,
      });
      const nextSize =
        promptTokens + (await this.gigaChat.countTokens([nextMessage]));
      if (nextSize >= size) {
        throw new BadGatewayException(
          'Не удалось сократить конспекты для общей проверки курса',
        );
      }
      summaries = next;
    }

    const uniqueIssues = new Map<
      string,
      CourseReportResult['issues'][number]
    >();
    // Если задание уже отмечено отдельной проверкой ответов, то же замечание
    // из общей проверки только дублирует его другими словами.
    const wrongAnswers = new Set(answerIssues.map((issue) => issue.entityId));
    for (const report of [...reports, { issues: answerIssues }]) {
      for (const issue of report.issues) {
        if (
          report.issues !== answerIssues &&
          issue.category === 'incorrect_exercise' &&
          wrongAnswers.has(issue.entityId)
        )
          continue;
        const key = JSON.stringify([
          issue.entityType,
          issue.entityId,
          issue.category,
          issue.reason.trim(),
        ]);
        const previous = uniqueIssues.get(key);
        if (!previous || issue.severity === 'critical')
          uniqueIssues.set(key, issue);
      }
    }
    const issues = [...uniqueIssues.values()];
    const score = Math.min(...reports.map((report) => report.score));
    return {
      isValid: !issues.some((issue) => issue.severity === 'critical'),
      score: answerIssues.length ? Math.min(score, WRONG_ANSWER_SCORE) : score,
      issues,
    };
  }

  // Проверка ответов по урокам: модель решает каждое задание сама и
  // сравнивает с ответом автора. Неверный ответ всегда блокирует публикацию.
  async checkAnswers(course: CourseDto): Promise<CourseReportResult['issues']> {
    const issues: CourseReportResult['issues'] = [];
    for (const module of course.modules) {
      for (const lesson of module.lessons) {
        const exercises = lesson.lessonBlocks.flatMap((block) =>
          block.exercise ? [block.exercise] : [],
        );
        if (!exercises.length) continue;
        const material = lesson.lessonBlocks
          .filter((block) => block.type === 'TEXT')
          .map((block) => block.content ?? '')
          .join('\n\n')
          .slice(0, ANSWER_MATERIAL_LIMIT);
        const message = JSON.stringify({
          lesson: lesson.name,
          material,
          exercises: exercises.map((exercise) => ({
            id: exercise.id,
            type: exercise.type,
            title: exercise.title,
            question: exercise.description,
            explanation: exercise.explanation ?? undefined,
            ...(exercise.type === 'TEXT_INPUT'
              ? { acceptedAnswers: exercise.acceptedAnswers }
              : {
                  options: exercise.exerciseOptions.map((option) => ({
                    text: option.option,
                    markedCorrect: option.isValid,
                  })),
                }),
          })),
        });
        const results = await this.askAnswers(message);
        const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
        for (const result of results) {
          const exercise = byId.get(result.id);
          if (!exercise || result.correct) continue;
          const solution = result.solution.trim();
          issues.push({
            entityType: 'exercise',
            entityId: exercise.id,
            category: 'incorrect_exercise',
            severity: 'critical',
            reason:
              `Урок «${lesson.name}», задание «${exercise.title}»: ` +
              (result.reason.trim() || 'ответ автора не совпадает с решением нейросети.') +
              (solution ? ` Решение нейросети: ${solution}.` : ''),
          });
        }
      }
    }
    return issues;
  }

  private async askAnswers(message: string) {
    for (let attempt = 1; ; attempt++) {
      const text = await this.gigaChat.sendMessage(message, COURSE_ANSWERS_PROMPT, {
        temperature: ANSWER_TEMPERATURE,
      });
      const parsed = AnswerCheckSchema.safeParse(parseJson(text));
      if (parsed.success) return parsed.data.exercises;
      const problems = parsed.error.issues
        .slice(0, 3)
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ');
      this.logger.warn(
        `Ответ о проверке заданий не прошёл схему (попытка ${attempt}): ${problems}; ${text.slice(0, 300)}`,
      );
      if (attempt >= ANSWER_ATTEMPTS)
        throw new BadGatewayException('Ответ GigaChat о проверке заданий не соответствует схеме');
    }
  }

  async prepareParts(
    course: CourseDto,
    promptTokens: number,
    availableTokens: number,
  ): Promise<PreparedCoursePart[]> {
    const parts: PreparedCoursePart[] = [];
    await this.appendUnit(
      { scope: 'course', context: {}, material: course },
      promptTokens,
      availableTokens,
      parts,
    );
    return parts;
  }

  private async appendUnit(
    unit: ReviewUnit,
    promptTokens: number,
    availableTokens: number,
    parts: PreparedCoursePart[],
  ): Promise<void> {
    const message = JSON.stringify(unit);
    const inputTokens =
      promptTokens + (await this.gigaChat.countTokens([message]));
    if (inputTokens <= availableTokens) {
      parts.push({ message, inputTokens });
      return;
    }

    const children = this.splitByStructure(unit);
    if (children.length) {
      for (const child of children) {
        await this.appendUnit(child, promptTokens, availableTokens, parts);
      }
      return;
    }

    const text = unit.scope === 'fragment' ? String(unit.material) : message;
    const characters = Array.from(text);
    if (characters.length < 2) {
      throw new PayloadTooLargeException(
        'Недостаточно места даже для минимального фрагмента',
      );
    }
    const middle = Math.floor(characters.length / 2);
    const fragments = [
      characters.slice(0, middle).join(''),
      characters.slice(middle).join(''),
    ];
    for (const fragment of fragments) {
      await this.appendUnit(
        { scope: 'fragment', context: {}, material: fragment },
        promptTokens,
        availableTokens,
        parts,
      );
    }
  }

  private splitByStructure(unit: ReviewUnit): ReviewUnit[] {
    const keys = {
      course: 'modules',
      module: 'lessons',
      lesson: 'lessonBlocks',
    } as const;
    if (
      unit.scope !== 'course' &&
      unit.scope !== 'module' &&
      unit.scope !== 'lesson'
    ) {
      return [];
    }
    const material = unit.material as Record<string, unknown>;
    const childKey = keys[unit.scope];
    const children = material[childKey] as Record<string, unknown>[];
    if (!children.length) return [];

    const { [childKey]: _omitted, ...metadata } = material;
    const childScope = {
      course: 'module',
      module: 'lesson',
      lesson: 'lessonBlock',
    } as const;

    return [
      {
        scope: unit.scope,
        context: unit.context,
        material: { ...metadata, [childKey]: [] },
      },
      ...children.map((child): ReviewUnit => ({
        scope: childScope[unit.scope as keyof typeof childScope],
        context: { ...unit.context, [unit.scope]: { id: material.id } },
        material: child,
      })),
    ];
  }

  private async checkTopic(course: CourseDto) {
    const message = JSON.stringify(topicDigest(course)).slice(0, 12000);
    for (let attempt = 1; ; attempt++) {
      const text = await this.gigaChat.sendMessage(message, COURSE_TOPIC_PROMPT);
      const parsed = TopicSchema.safeParse(parseJson(text));
      if (parsed.success)
        return { isIt: parsed.data.verdict === 'IT', reason: parsed.data.reason };
      this.logger.warn(
        `Ответ о теме курса не прошёл схему (попытка ${attempt}): ${text.slice(0, 300)}`,
      );
      if (attempt >= TOPIC_ATTEMPTS)
        throw new BadGatewayException('Ответ GigaChat о теме курса не соответствует схеме');
    }
  }

  private async reviewPart(
    message: string,
    allowedEntities: Set<string>,
  ): Promise<PartReport> {
    const text = await this.gigaChat.sendMessage(message, COURSE_REVIEW_PROMPT);
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      throw new BadGatewayException(
        'GigaChat вернул отчёт в неверном формате JSON',
      );
    }
    const parsed = PartReportSchema.safeParse(value);
    if (!parsed.success)
      throw new BadGatewayException('Отчёт GigaChat не соответствует схеме');

    // GigaChat иногда путает идентификаторы. Раньше из-за этого отбрасывалась
    // вся проверка; теперь замечание сохраняется и относится ко всему курсу.
    const courseKey = [...allowedEntities].find((key) => key.startsWith('course:'));
    const issues = parsed.data.issues.map((found) => {
      let issue = found;
      if (courseKey && !allowedEntities.has(`${issue.entityType}:${issue.entityId}`)) {
        issue = { ...issue, entityType: 'course', entityId: courseKey.slice('course:'.length) };
      }
      // Бессмысленный текст, заглушки и не-IT тематика блокируют курс
      // даже при warning от модели.
      if (
        issue.category === 'meaningless_text' ||
        issue.category === 'placeholder' ||
        issue.category === 'not_it'
      ) {
        return { ...issue, severity: 'critical' as const };
      }
      return issue;
    });

    return {
      ...parsed.data,
      issues,
      isValid: !issues.some((issue) => issue.severity === 'critical'),
    };
  }

  private entityKeys(course: CourseDto): Set<string> {
    const keys = new Set<string>([`course:${course.id}`]);
    for (const module of course.modules) {
      keys.add(`module:${module.id}`);
      for (const lesson of module.lessons) {
        keys.add(`lesson:${lesson.id}`);
        for (const block of lesson.lessonBlocks) {
          keys.add(`lessonBlock:${block.id}`);
          if (block.exercise) {
            keys.add(`exercise:${block.exercise.id}`);
            for (const option of block.exercise.exerciseOptions) {
              keys.add(`exerciseOption:${option.id}`);
            }
          }
        }
      }
    }
    return keys;
  }
}
