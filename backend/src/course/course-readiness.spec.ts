import { readinessIssues, theoryIssue } from './course-readiness.js';

describe('Минимальное содержание теоретического шага', () => {
  it.each([
    null,
    '',
    '   ',
    'HTML',
    '**HTML**',
    '*теория*',
    'HTML!',
    '## Основы программирования',
    '# Заголовки\n\n## Абзацы\n\n### Ссылки',
    'Основы программирования\n=======================',
    'Основы программирования\n-----------------------',
    '> ## Основы программирования',
    '- ## Основы программирования',
    '## Введение\n\nHTML',
    '[HTML](https://example.com/несколько/слов)',
    '[HTML][guide]\n\n[guide]: https://example.com/несколько/слов',
    '&#72;TML',
    'HT**M**L',
    '---\n\n***',
  ])('блокирует неполную теорию %j', (content) => {
    expect(theoryIssue(content)).toBeTypeOf('string');
  });

  it.each([
    'HTML обозначает язык разметки.',
    '## Абзацы\n\nЭлемент p обозначает абзац.',
    'Элемент **p** обозначает абзац.',
    'Используйте [справочник](https://example.com).',
    'Параграф\n=========\n\nЭлемент p обозначает абзац.',
    'Команда выводит текст.\n\n```sh\n# Комментарий примера\necho hello\n```',
    '    # Это строка примера кода',
  ])('сохраняет короткое содержание и код %j', (content) => {
    expect(theoryIssue(content)).toBeUndefined();
  });

  it.each([
    'Циклы в JavaScript',
    '## Урок\n\nЦиклы в JavaScript.',
    '**Циклы** JavaScript',
  ])('блокирует шаг, повторяющий название урока %j', (content) => {
    expect(theoryIssue(content, 'Циклы в JavaScript')).toContain('название');
  });

  it('пропускает шаг, который объясняет тему урока', () => {
    expect(
      theoryIssue('Цикл for повторяет код.', 'Циклы в JavaScript'),
    ).toBeUndefined();
  });

  it('показывает конкретный плохой шаг среди нормального материала', () => {
    const issues = readinessIssues({
      name: 'HTML',
      description: 'Создание страницы',
      modules: [
        {
          name: 'Основы',
          lessons: [
            {
              name: 'Знакомство',
              lessonBlocks: Array.from({ length: 153 }, (_, index) => ({
                type: 'TEXT',
                position: index + 1,
                exercise: null,
                content:
                  index === 80
                    ? '## Основы программирования'
                    : 'Элемент p обозначает абзац.',
              })),
            },
          ],
        },
      ],
    });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain('блок 81');
    expect(issues[0]).toContain('Знакомство');
  });
});
