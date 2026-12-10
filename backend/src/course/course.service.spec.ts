import { CourseService } from './course.service.js';

function setup(review: () => Promise<unknown>) {
  const prisma = {
    course: {
      findUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'c1', modules: [] }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const courseReview = { reviewCourse: vi.fn(review) };
  const service = new CourseService(
    prisma as any,
    {} as any,
    {} as any,
    courseReview as any,
  );
  return { service, prisma, courseReview };
}

describe('CourseService.runAiReview', () => {
  it('публикует курс без критических замечаний', async () => {
    const report = { isValid: true, score: 90, issues: [] };
    const { service, prisma } = setup(async () => report);

    await service.runAiReview('c1');

    expect(prisma.course.updateMany).toHaveBeenCalledWith({
      where: { id: 'c1', status: 'PENDING_REVIEW' },
      data: {
        status: 'PUBLISHED',
        publishedAt: expect.any(Date),
        aiReport: report,
        aiReviewedAt: expect.any(Date),
      },
    });
  });

  it('возвращает курс на доработку при критических замечаниях', async () => {
    const report = {
      isValid: false,
      score: 40,
      issues: [
        {
          entityType: 'lesson',
          entityId: 'l1',
          severity: 'critical',
          reason: 'Пусто',
        },
        {
          entityType: 'lesson',
          entityId: 'l2',
          severity: 'warning',
          reason: 'Мало примеров',
        },
      ],
    };
    const { service, prisma } = setup(async () => report);

    await service.runAiReview('c1');

    const { data } = prisma.course.updateMany.mock.calls[0][0];
    expect(data.status).toBe('CHANGES_REQUESTED');
    expect(data.aiReport).toBe(report);
    expect(data.reviewComment).toContain('1');
  });

  it('возвращает курс в черновик, если нейросеть не ответила', async () => {
    const { service, prisma } = setup(async () => {
      throw new Error('GigaChat недоступен');
    });
    vi.spyOn(service['logger'], 'error').mockImplementation(() => undefined);

    await service.runAiReview('c1');

    const { data } = prisma.course.updateMany.mock.calls[0][0];
    expect(data.status).toBe('DRAFT');
    expect(data.reviewComment).toContain('GigaChat недоступен');
  });
});

it('блокирует отправку курса с одним заголовком до вызова ИИ', async () => {
  const snapshot = {
    name: 'HTML',
    description: 'Основы',
    modules: [
      {
        name: 'Модуль',
        lessons: [
          {
            name: 'Урок',
            lessonBlocks: [
              {
                type: 'TEXT',
                position: 1,
                content: '## Основы программирования',
                exercise: null,
              },
            ],
          },
        ],
      },
    ],
  };
  const transaction = {
    course: {
      findUniqueOrThrow: vi.fn().mockResolvedValue(snapshot),
      update: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
  };
  const review = { reviewCourse: vi.fn() };
  type Dependencies = ConstructorParameters<typeof CourseService>;
  const service = new CourseService(
    prisma as unknown as Dependencies[0],
    {
      ensureEditable: vi.fn().mockResolvedValue(undefined),
    } as unknown as Dependencies[1],
    {
      sync: vi.fn().mockResolvedValue(undefined),
    } as unknown as Dependencies[2],
    review as unknown as Dependencies[3],
  );
  await expect(service.submitForReview('c1', 'user-1')).rejects.toThrow();
  expect(transaction.course.update).not.toHaveBeenCalled();
  expect(review.reviewCourse).not.toHaveBeenCalled();
});
