import modules from './demo-course.json';

export const course = { key: 'course', name: 'Основы HTML', modules };
export const lessons = modules.flatMap((module, moduleIndex) =>
  module.lessons.map((lesson, index) => ({
    ...lesson, module, moduleIndex, index,
    id: module.key + '/' + lesson.key,
  })),
);

export const documents = new Map([
  [course.key, { kind: 'course', name: course.name }],
  ...modules.map((module) => [module.key, { kind: 'module', ...module }]),
  ...lessons.map((lesson) => [lesson.id, { kind: 'lesson', ...lesson }]),
]);

export function completion(record) {
  return Number(Boolean(record?.read)) + Object.values(record?.passed ?? {}).filter(Boolean).length;
}

export function isCorrect(exercise, value) {
  if (exercise.type === 'TEXT_INPUT') {
    const normalize = (s) => s.trim().toLowerCase();
    return exercise.acceptedAnswers.some((text) => normalize(text) === normalize(value));
  }
  const selection = exercise.type === 'SINGLE_CHOICE' ? [value] : value;
  return selection.length === exercise.correctIndexes.length &&
    exercise.correctIndexes.every((index) => selection.includes(index));
}
