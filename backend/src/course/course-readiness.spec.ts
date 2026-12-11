import { imageIssue, readinessIssues, theoryIssue } from './course-readiness.js';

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

describe('Картинки в тексте урока', () => {
  it.each([
    'Танк ![т-34](https://example.com/t34.png) едет.',
    '![x](//example.com/a.png)',
    '![x](/illustrations/../secret.png)',
    '![x][pic]\n\n[pic]: https://example.com/a.png',
    '![x](data:image/png;base64,AAAA)',
  ])('блокирует чужую картинку %j', (content) => {
    expect(imageIssue(content)).toBeTypeOf('string');
  });

  it.each([
    'Схема: ![блочная модель](/illustrations/html-course/box.png)',
    'Ссылка на [MDN](https://developer.mozilla.org) разрешена.',
    'Без картинок.',
    null,
  ])('пропускает свои картинки и ссылки %j', (content) => {
    expect(imageIssue(content)).toBeUndefined();
  });
});
