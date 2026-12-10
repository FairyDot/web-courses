import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useSession } from '../lib/session.jsx';
import { Empty, PageHead, State, link, useData } from './common.jsx';
import { CourseDeck, LessonView, Suit } from './Deck.jsx';
import { techOf } from './tech.js';

const pr = new Intl.PluralRules('ru');
const plural = (n, one, few, many) =>
  ({ one, few, many, other: many })[pr.select(n)];

export function Study({ path }) {
  const [, c, m, l, focus] = path;
  return l ? (
    <LessonView c={c} m={m} l={l} focus={focus} />
  ) : (
    <CourseDeck courseId={c} />
  );
}

function progressOf(course) {
  if (!course) return null;
  const lessons = course.modules.flatMap((m) => m.lessons);
  const done = lessons.filter(
    (l) => l.total > 0 && l.completedIds.length >= l.total,
  ).length;
  const touched = lessons.some((l) => l.completedIds.length > 0);
  return { done, total: lessons.length, touched };
}

export function DeckBox({ course, progress, index = 0, preview = false }) {
  const tech = techOf(course.name + ' ' + (course.description ?? ''), index);
  const state = !progress?.touched
    ? null
    : progress.done >= progress.total
      ? 'done'
      : 'started';
  const Tag = preview ? 'div' : 'a';
  return (
    <Tag
      className={'deckbox' + (state ? ' ' + state : '')}
      href={preview ? undefined : link('learn', course.id)}
      style={{ '--suit-bg': tech.bg, '--suit-fg': tech.fg, '--i': index }}
    >
      <span className="box" aria-hidden="true">
        <span className="box-card c1" />
        <span className="box-card c2">
          <Suit tech={tech} size="xs" />
        </span>
      </span>
      <span className="box-front">
        <span className="box-band">
          <Suit tech={tech} size="sm" />
          {state === 'done' && <span className="box-seal">собрана</span>}
        </span>
        <strong className="box-title">{course.name}</strong>
        {course.description && (
          <span className="box-desc">{course.description}</span>
        )}
        {course.authorName && (
          <span className="box-author">автор: {course.authorName}</span>
        )}
        <span className="box-meta">
          {course.moduleCount != null && (
            <>
              {course.moduleCount}{' '}
              {plural(course.moduleCount, 'масть', 'масти', 'мастей')} ·{' '}
              {course.lessonCount}{' '}
              {plural(course.lessonCount, 'карта', 'карты', 'карт')}
            </>
          )}
        </span>
        {state && (
          <span className="box-progress">
            <span
              className="box-bar"
              style={{ '--p': progress.done / Math.max(progress.total, 1) }}
            />
            <small>
              {state === 'done'
                ? 'Все карты собраны'
                : `Собрано ${progress.done} из ${progress.total}`}
            </small>
          </span>
        )}
      </span>
    </Tag>
  );
}

export function Catalog() {
  const catalog = useData('/catalog');
  const { courses } = useSession();
  const [q, setQ] = useState('');
  const [suit, setSuit] = useState('');
  const progress = useMemo(
    () => new Map((courses ?? []).map((c) => [c.id, progressOf(c)])),
    [courses],
  );
  return (
    <>
      <PageHead title="Полка курсов" section="Выбери колоду" />
      <State resource={catalog}>
        {(data) => {
          const withTech = data.map((c, i) => ({
            ...c,
            tech: techOf(c.name + ' ' + (c.description ?? ''), i),
          }));
          const suits = [
            ...new Map(withTech.map((c) => [c.tech.label, c.tech])).values(),
          ];
          const shown = withTech.filter(
            (c) =>
              (!suit || c.tech.label === suit) &&
              c.name.toLowerCase().includes(q.trim().toLowerCase()),
          );
          return (
            <>
              <div className="shelf-tools">
                <label className="search">
                  <Search size={16} />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Найти курс"
                    aria-label="Найти курс"
                  />
                </label>
                {suits.length > 1 && (
                  <div className="suit-filter" aria-label="Фильтр по масти">
                    {suits.map((t) => (
                      <button
                        key={t.label}
                        aria-pressed={suit === t.label}
                        onClick={() => setSuit(suit === t.label ? '' : t.label)}
                      >
                        <Suit tech={t} size="xs" />
                        {suit === t.label && <X size={13} aria-label="Сбросить" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {shown.length ? (
                <div className="shelf">
                  {shown.map((c, i) => (
                    <DeckBox
                      key={c.id}
                      course={c}
                      index={i}
                      progress={progress.get(c.id)}
                    />
                  ))}
                </div>
              ) : (
                <Empty>
                  {q || suit
                    ? 'На полке нет таких колод. Сбрось поиск или фильтр.'
                    : 'Полка пока пустая — опубликованные курсы появятся здесь.'}
                </Empty>
              )}
            </>
          );
        }}
      </State>
    </>
  );
}

export function Progress() {
  const { courses } = useSession();
  const catalog = useData('/catalog');
  const started = (courses ?? [])
    .map((c) => ({ c, p: progressOf(c) }))
    .filter((x) => x.p.touched);
  const info = new Map((catalog.data ?? []).map((c) => [c.id, c]));
  return (
    <>
      <PageHead section="Личный кабинет" title="Моё обучение" />
      {started.length ? (
        <>
          <div className="shelf">
            {started.map(({ c, p }, i) => (
              <DeckBox
                key={c.id}
                index={i}
                course={{ ...info.get(c.id), id: c.id, name: c.name }}
                progress={p}
              />
            ))}
          </div>
        </>
      ) : (
        <Empty>Здесь появятся колоды, которые ты начал проходить.</Empty>
      )}
      <a className="outline" href={link('catalog')}>
        Выбрать колоду на полке <ArrowRight size={16} />
      </a>
    </>
  );
}
