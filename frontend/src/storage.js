import { documents, lessons } from './course.js';

const key = 'web-courses:demo:workspace:v1';
const initial = {
  tabs: ['course', lessons[0].id], active: lessons[0].id,
  split: true, records: {}, expanded: [lessons[0].module.key],
};

export function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved || !Array.isArray(saved.tabs)) return initial;
    const tabs = saved.tabs.filter((id) => documents.has(id));
    return { ...initial, ...saved, tabs, active: tabs.includes(saved.active) ? saved.active : tabs.at(-1) };
  } catch {
    return initial;
  }
}

export function persist(value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage may be unavailable. */ }
}

export function scrollPosition(id, value) {
  const scrollKey = key + '/scroll/' + id;
  try {
    if (value !== undefined) sessionStorage.setItem(scrollKey, String(value));
    return Number(sessionStorage.getItem(scrollKey)) || 0;
  } catch {
    return 0;
  }
}
