import {
  BadGatewayException,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';
import { z } from 'zod';
import { theoryIssue } from '../course/course-readiness.js';
import { GigaChatService } from './gigachat.service.js';
import { COURSE_REVIEW_PROMPT } from './course-review.prompt.js';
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

@Injectable()
export class CourseReviewService {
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
    for (const report of reports) {
      for (const issue of report.issues) {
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
    return {
      isValid: !issues.some((issue) => issue.severity === 'critical'),
      score: Math.min(...reports.map((report) => report.score)),
      issues,
    };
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

    for (const issue of parsed.data.issues) {
      if (!allowedEntities.has(`${issue.entityType}:${issue.entityId}`)) {
        throw new BadGatewayException(
          'GigaChat указал неизвестный элемент курса',
        );
      }
    }
    // Бессмысленный текст и заглушки блокируют курс даже при warning от модели.
    const issues = parsed.data.issues.map((issue) => {
      if (
        issue.category === 'meaningless_text' ||
        issue.category === 'placeholder'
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
