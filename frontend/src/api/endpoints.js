import { api } from './client.js';

const base = {
  course: (c) => `/course/${c}`,
  module: (c, m) => `/course/${c}/module/${m}`,
  lesson: (c, m, l) => `/course/${c}/module/${m}/lesson/${l}`,
  block: (c, m, l, b) => `/course/${c}/module/${m}/lesson/${l}/lessonBlock/${b}`,
  exercise: (c, m, l, b, e) => `/course/${c}/module/${m}/lesson/${l}/lessonBlock/${b}/exercise${e ? '/' + e : ''}`,
};

const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);

function normalizeLesson(data) {
  const lesson = data?.lesson ?? data ?? {};
  const blocks = [...(lesson.lessonBlocks ?? [])].sort(byPosition).map((block, index) => {
    const ex = block.exercise;
    return {
      id: block.id ?? null,
      index,
      position: block.position ?? index + 1,
      isCompleted: block.isCompleted ?? null,
      type: block.type ?? (ex ? 'EXERCISE' : 'TEXT'),
      content: block.content ?? '',
      exercise: ex ? {
        id: ex.id ?? block.exerciseId ?? null,
        title: ex.title ?? '',
        description: ex.description ?? '',
        type: ex.type,
        hint: ex.hint ?? null,
        explanation: ex.explanation ?? null,
        options: [...(ex.exerciseOptions ?? [])].sort(byPosition)
          .map((o) => ({ id: o.id ?? null, text: o.option })),
      } : null,
    };
  });
  return {
    name: lesson.name ?? '',
    description: lesson.description ?? '',
    progressPercent: data?.progressPercent ?? 0,
    blocks,
  };
}

export const Api = {
  catalog: () => api('/catalog'),
  me: () => api('/auth/me'),
  progress: () => api('/user/me/progress'),
  profile: () => api('/user/me/profile'),
  updateMe: (body) => api('/user/me', { method: 'PATCH', body }),
  becomeAuthor: () => api('/user/me/become-author', { method: 'POST' }),

  reviewDue: (limit = 10) => api('/review/due?limit=' + limit),
  reviewStats: () => api('/review/stats'),
  reviewExercise: (id, tagId, exerciseAnswer) => api(`/review/exercise/${id}`, { method: 'POST', body: { tagId, exerciseAnswer } }),
  reviewCard: (id, body) => api(`/review/card/${id}`, { method: 'POST', body }),

  reviseCourse: (id) => api(`/course/${id}/revise`, { method: 'POST' }),
  achievements: (c) => api(`/course/${c}/achievements`),
  createAchievement: (c, body) => api(`/course/${c}/achievements`, { method: 'POST', body }),
  updateAchievement: (c, a, body) => api(`/course/${c}/achievements/${a}`, { method: 'PATCH', body }),
  deleteAchievement: (c, a) => api(`/course/${c}/achievements/${a}`, { method: 'DELETE' }),

  course: (id, editor = false) => api(base.course(id) + (editor ? '/editor' : '')),
  createCourse: (body) => api('/course', { method: 'POST', body }),
  updateCourse: (id, body) => api(base.course(id), { method: 'PATCH', body }),
  deleteCourse: (id) => api(base.course(id), { method: 'DELETE' }),

  createModule: (c, body) => api(`${base.course(c)}/module`, { method: 'POST', body }),
  updateModule: (c, m, body) => api(base.module(c, m), { method: 'PATCH', body }),
  deleteModule: (c, m) => api(base.module(c, m), { method: 'DELETE' }),

  lesson: async (c, m, l, editor = false) => normalizeLesson(await api(base.lesson(c, m, l) + (editor ? '/editor' : ''))),
  createLesson: (c, m, body) => api(`${base.module(c, m)}/lesson`, { method: 'POST', body }),
  updateLesson: (c, m, l, body) => api(base.lesson(c, m, l), { method: 'PATCH', body }),
  deleteLesson: (c, m, l) => api(base.lesson(c, m, l), { method: 'DELETE' }),
  createBlock: (c, m, l, body) => api(`${base.lesson(c, m, l)}/lessonBlock`, { method: 'POST', body }),
  updateBlock: (c, m, l, b, body) => api(base.block(c, m, l, b), { method: 'PATCH', body }),
  deleteBlock: (c, m, l, b) => api(base.block(c, m, l, b), { method: 'DELETE' }),

  exerciseForEditor: (c, m, l, b, e) => api(`${base.exercise(c, m, l, b, e)}/editor`),
  createExercise: (c, m, l, b, body) => api(base.exercise(c, m, l, b), { method: 'POST', body }),
  updateExercise: (c, m, l, b, e, body) => api(base.exercise(c, m, l, b, e), { method: 'PATCH', body }),
  saveOptions: (c, m, l, b, e, options) => api(`${base.exercise(c, m, l, b, e)}/exerciseOptions`, { method: 'POST', body: options }),

  completeTextBlock: (c, m, l, blockId) =>
    api(`${base.lesson(c, m, l)}/lessonBlock/${blockId}/complete`, { method: 'POST' }),

  submitAttempt: (exerciseId, exerciseAnswer) =>
    api('/attempts', { method: 'POST', body: { exerciseId, exerciseAnswer } }),

  cards: () => api('/card'),
  createCard: (body) => api('/card', { method: 'POST', body }),
  updateCard: (id, body) => api(`/card/${id}`, { method: 'PATCH', body }),
  deleteCard: (id) => api(`/card/${id}`, { method: 'DELETE' }),
};
