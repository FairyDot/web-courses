import React, { useEffect, useState } from 'react';
import {
  Crown,
  Flame,
  Layers,
  Library,
  Lock,
  Rocket,
  Spade,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react';

export const ICONS = {
  card: Layers,
  suit: Spade,
  deck: Library,
  spark: Sparkles,
  crown: Crown,
  flame: Flame,
  star: Star,
  trophy: Trophy,
  target: Target,
  rocket: Rocket,
};

export const ICON_NAMES = {
  card: 'Карты',
  suit: 'Масть',
  deck: 'Колода',
  spark: 'Искра',
  crown: 'Корона',
  flame: 'Огонь',
  star: 'Звезда',
  trophy: 'Кубок',
  target: 'Мишень',
  rocket: 'Ракета',
};

export const KIND_LABELS = {
  FIRST_LESSON: 'Первый пройденный урок',
  LESSONS_DONE: 'Пройдено N уроков',
  MODULE_DONE: 'Пройден модуль',
  COURSE_DONE: 'Пройден весь курс',
  NO_MISTAKES_LESSON: 'Урок без ошибок',
  PERFECT_COURSE: 'Курс, не больше N ошибок',
  STREAK: 'Дней подряд',
  COURSES_DONE: 'Пройдено курсов',
};

export const THRESHOLD_LABELS = {
  LESSONS_DONE: 'Сколько уроков пройти',
  PERFECT_COURSE: 'Сколько ошибок можно допустить',
};

export function AchIcon({ icon, size = 22 }) {
  const Icon = ICONS[icon] ?? Star;
  return <Icon size={size} aria-hidden="true" />;
}

export function Medal({ achievement, locked = false, size = 'md' }) {
  return (
    <span className={'medal medal-' + size + (locked ? ' locked' : '')} aria-hidden="true">
      {locked ? <Lock size={size === 'sm' ? 14 : 18} /> : <AchIcon icon={achievement.icon} size={size === 'sm' ? 15 : 22} />}
    </span>
  );
}

const EVENT = 'codeck:achievements';

export function announceAchievements(list) {
  if (list?.length) window.dispatchEvent(new CustomEvent(EVENT, { detail: list }));
}

export function AchievementToasts() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const onEvent = (e) => {
      const stamp = Date.now();
      const fresh = e.detail.map((a, i) => ({ ...a, key: a.id + ':' + stamp + ':' + i }));
      setItems((list) => [...list, ...fresh].slice(-4));
      for (const a of fresh)
        setTimeout(() => setItems((list) => list.filter((x) => x.key !== a.key)), 6500);
    };
    window.addEventListener(EVENT, onEvent);
    return () => window.removeEventListener(EVENT, onEvent);
  }, []);
  if (!items.length) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((a) => (
        <div className="toast" key={a.key}>
          <Medal achievement={a} />
          <div>
            <small>Новая ачивка</small>
            <strong>{a.title}</strong>
            <span>{a.description}</span>
          </div>
          <button
            aria-label="Закрыть"
            onClick={() => setItems((list) => list.filter((x) => x.key !== a.key))}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
