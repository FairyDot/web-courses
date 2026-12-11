import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from 'lucide-react';
import { Api } from '../api/endpoints.js';
import { useSession } from '../lib/session.jsx';
import { Empty, Form, PageHead, State, link, useData } from './common.jsx';
import { Md } from './markdown.jsx';
import { moduleTech, techOf } from './tech.js';
import { announceAchievements } from './achievements.jsx';

const HINT_AFTER = 3;

export function RevisionNote() {
  return (
    <div className="notice revision-note" role="note">
      Автор сейчас дорабатывает этот курс. Ты можешь продолжать, но материалы
      могут поменяться.
    </div>
  );
}

export const rankOf = (n) =>
  ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[n] ?? String(n);

const rules = new Intl.PluralRules('ru');
const counted = (n, one, few, many) =>
  `${n} ${{ one, few, many, other: many }[rules.select(n)]}`;
const pad = (n) => String(n).padStart(2, '0');
const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);
const reducedMotion = () =>
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

const lastKey = (courseId) => 'deck:last:' + courseId;
function remember(courseId, lessonId) {
  try {
    sessionStorage.setItem(lastKey(courseId), lessonId);
  } catch {
  }
}
function recall(courseId) {
  try {
    return sessionStorage.getItem(lastKey(courseId));
  } catch {
    return null;
  }
}

function buildDeck(course, progress) {
  const prog = new Map(
    (progress?.modules ?? []).flatMap((m) => m.lessons).map((l) => [l.id, l]),
  );
  let number = 0;
  return [...course.modules].sort(byPosition).flatMap((m, mi) => {
    const tech = moduleTech(m, mi);
    return [...m.lessons].sort(byPosition).map((l, li) => {
      const p = prog.get(l.id);
      const total = p?.total ?? null;
      const done = p?.completedIds.length ?? 0;
      return {
        id: l.id,
        moduleId: m.id,
        module: m.name,
        moduleIndex: mi,
        tech,
        rank: rankOf(li + 1),
        number: ++number,
        name: l.name,
        description: l.description ?? '',
        total,
        done,
        state:
          total > 0 && done >= total ? 'done' : done > 0 ? 'partial' : 'todo',
      };
    });
  });
}

function useDeck(courseData, courseId) {
  const session = useSession();
  const progress = session.courses?.find((x) => x.id === courseId);
  const cards = useMemo(
    () => (courseData ? buildDeck(courseData, progress) : []),
    [courseData, progress],
  );
  return { cards };
}

function useKeys(handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t.closest?.('input, textarea, select, [contenteditable="true"]'))
        return;
      if (
        (e.key === ' ' || e.key === 'Enter') &&
        t.closest?.('button, a, summary, label')
      )
        return;
      ref.current(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function Suit({ tech, size = 'md', className = '' }) {
  return (
    <span
      className={`suit suit-${size} ${className}`}
      style={{ '--suit-bg': tech.bg, '--suit-fg': tech.fg }}
    >
      {tech.label}
    </span>
  );
}

function StateMark({ card }) {
  if (card.state === 'done')
    return (
      <span className="state done">
        <Check size={13} /> пройден
      </span>
    );
  if (card.state === 'partial')
    return (
      <span className="state partial">
        {card.done} из {card.total}
      </span>
    );
  return <span className="state todo">не начат</span>;
}

function LessonCard({ card, courseId, flipped, onFlip }) {
  const info = useData(
    flipped
      ? `/course/${courseId}/module/${card.moduleId}/lesson/${card.id}`
      : null,
  );
  const lesson = info.data?.lesson;
  const blocks = lesson?.lessonBlocks ?? [];
  const texts = blocks.filter((b) => b.type === 'TEXT').length;
  const tasks = blocks.length - texts;
  const description = card.description || lesson?.description || '';
  const percent =
    card.total > 0 ? Math.round((card.done / card.total) * 100) : 0;
  const open = link('learn', courseId, card.moduleId, card.id);

  return (
    <div className={'pcard' + (flipped ? ' flipped' : '')}>
      <div
        className="pcard-inner"
        onClick={(e) => {
          if (!e.target.closest('a, button')) onFlip();
        }}
      >
        <section className="pside back" aria-hidden={flipped}>
          <div className="back-frame">
            <div className="back-top">
              <span>№ {pad(card.number)}</span>
              <StateMark card={card} />
            </div>
            <span className="back-emblem" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <h2>{card.name}</h2>
            <small className="flip-hint">
              <RotateCw size={13} /> переверни — там масть
            </small>
          </div>
        </section>

        <section
          className="pside face"
          aria-hidden={!flipped}
          style={{ '--suit-bg': card.tech.bg }}
        >
          <span className="corner" aria-hidden="true">
            <b>{card.rank}</b>
            <Suit tech={card.tech} size="xs" />
          </span>
          <span className="corner br" aria-hidden="true">
            <b>{card.rank}</b>
            <Suit tech={card.tech} size="xs" />
          </span>
          <div className="face-body">
            <Suit tech={card.tech} size="lg" className="face-suit" />
            <div className="face-module">
              {card.module}, карта {card.rank}
            </div>
            <h3>{card.name}</h3>
            {description && <p className="face-desc">{description}</p>}
            <dl className="face-stats">
              {lesson ? (
                <>
                  <div>
                    <dt>материалы</dt>
                    <dd>{texts}</dd>
                  </div>
                  <div>
                    <dt>задания</dt>
                    <dd>{tasks}</dd>
                  </div>
                </>
              ) : (
                <div>
                  <dt>блоков</dt>
                  <dd>{card.total ?? (info.error ? '—' : '…')}</dd>
                </div>
              )}
              <div>
                <dt>пройдено</dt>
                <dd>{percent}%</dd>
              </div>
            </dl>
            <div className="face-bar" aria-hidden="true">
              <span style={{ transform: `scaleX(${percent / 100})` }} />
            </div>
            <a
              className="face-open"
              href={open}
              tabIndex={flipped ? 0 : -1}
              onClick={() => remember(courseId, card.id)}
            >
              {card.state === 'done'
                ? 'Повторить урок'
                : card.state === 'partial'
                  ? 'Продолжить урок'
                  : 'Открыть урок'}
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

function suitProgress(g) {
  const done = g.cards.filter((c) => c.state === 'done').length;
  return done === g.cards.length
    ? 'вся масть собрана'
    : `${done} из ${counted(g.cards.length, 'карты', 'карт', 'карт')}`;
}

function MiniCard({ card, current, onClick, href, courseId, order }) {
  const props = {
    className: 'mini ' + card.state,
    style: { '--i': order ?? 0, '--suit-bg': card.tech.bg },
    'aria-current': current ? 'true' : undefined,
    'aria-label': `Урок ${card.number}, ${card.tech.label} ${card.rank}: ${card.name}${
      card.state === 'done'
        ? ', пройден'
        : card.state === 'partial'
          ? ', начат'
          : ''
    }`,
    title: card.name,
  };
  const body = (
    <>
      <span className="mini-rank">{card.rank}</span>
      <Suit tech={card.tech} size="xs" />
      {card.state === 'done' && (
        <span className="mini-done" aria-hidden="true">
          <Check size={11} strokeWidth={3} />
        </span>
      )}
      {card.state === 'partial' && (
        <span className="mini-partial" aria-hidden="true" />
      )}
    </>
  );
  return href ? (
    <a {...props} href={href} onClick={() => remember(courseId, card.id)}>
      {body}
    </a>
  ) : (
    <button {...props} type="button" onClick={onClick}>
      {body}
    </button>
  );
}

function DeckProgress({ cards }) {
  const finished = cards.filter((c) => c.state === 'done').length;
  return (
    <div className="deck-progress">
      <div className="deck-progress-text">
        Пройдено <b>{finished}</b> из{' '}
        {counted(cards.length, 'урока', 'уроков', 'уроков')}
      </div>
      <div className="segments" aria-hidden="true">
        {cards.map((c) => (
          <span
            key={c.id}
            className={c.state}
            style={{ '--suit-bg': c.tech.bg }}
          />
        ))}
      </div>
    </div>
  );
}

export function CourseDeck({ courseId }) {
  const course = useData('/course/' + courseId);
  return (
    <State resource={course}>
      {(data) => (
        <>
          {data.inRevision && <RevisionNote />}
          <DeckTable data={data} courseId={courseId} />
        </>
      )}
    </State>
  );
}

const SWIPE = 70;

function DeckTable({ data, courseId }) {
  const { cards } = useDeck(data, courseId);
  const [index, setIndex] = useState(() => {
    const saved = cards.findIndex((c) => c.id === recall(courseId));
    if (saved >= 0) return saved;
    const open = cards.findIndex((c) => c.state !== 'done');
    return open < 0 ? 0 : open;
  });
  const [flipped, setFlipped] = useState(false);
  const [dir, setDir] = useState(0);
  const [dx, setDx] = useState(0);
  const drag = useRef(null);
  const suppressClick = useRef(false);

  const modules = useMemo(() => {
    const groups = [];
    for (const c of cards) {
      const g = (groups[c.moduleIndex] ??= {
        id: c.moduleId,
        name: c.module,
        tech: c.tech,
        index: c.moduleIndex,
        cards: [],
      });
      g.cards.push(c);
    }
    return groups.filter(Boolean);
  }, [cards]);

  const card = cards[Math.min(index, cards.length - 1)];
  const move = (to) => {
    const next = Math.max(0, Math.min(cards.length - 1, to));
    if (next === index) return;
    setDir(next > index ? 1 : -1);
    setFlipped(false);
    setIndex(next);
  };
  const flip = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setFlipped((v) => !v);
  };

  useKeys((e) => {
    if (!card) return;
    if (e.key === 'ArrowRight') move(index + 1);
    else if (e.key === 'ArrowLeft') move(index - 1);
    else if (e.key === ' ' || e.key === 'f' || e.key === 'а') {
      e.preventDefault();
      setFlipped((v) => !v);
    } else if (e.key === 'Enter') {
      remember(courseId, card.id);
      location.hash = link('learn', courseId, card.moduleId, card.id);
    }
  });

  const pointer = {
    onPointerDown(e) {
      if (e.button !== 0 || e.target.closest('a, button')) return;
      drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const ddx = e.clientX - d.x;
      if (!d.moved && Math.abs(ddx) > 8 && Math.abs(ddx) > Math.abs(e.clientY - d.y)) {
        d.moved = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
      if (d.moved) setDx(ddx);
    },
    onPointerUp(e) {
      const d = drag.current;
      drag.current = null;
      if (!d?.moved) return;
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 0);
      const ddx = e.clientX - d.x;
      setDx(0);
      if (ddx < -SWIPE) move(index + 1);
      else if (ddx > SWIPE) move(index - 1);
    },
    onPointerCancel() {
      drag.current = null;
      setDx(0);
    },
  };

  return (
    <>
      <a className="back" href={link('catalog')}>
        <ArrowLeft size={15} /> Все курсы
      </a>
      <PageHead title={data.name} />
      <div className="deck-intro">
        <div>
          {data.description && <p>{data.description}</p>}
          {data.authorName && (
            <p className="deck-author">Автор курса: {data.authorName}</p>
          )}
        </div>
        {cards.length > 0 && <DeckProgress cards={cards} />}
      </div>

      {!card ? (
        <Empty>В этой колоде пока нет карт — уроки появятся позже.</Empty>
      ) : (
        <>
          <div className="table">
            <section className="felt" aria-label="Текущая карта">
              <div className="stage">
                <button
                  className="stage-nav"
                  aria-label="Предыдущая карта"
                  disabled={index === 0}
                  onClick={() => move(index - 1)}
                >
                  <ChevronLeft size={22} />
                </button>
                <div className="pile" {...pointer}>
                  {index < cards.length - 2 && <span className="ghost g2" />}
                  {index < cards.length - 1 && <span className="ghost g1" />}
                  <div
                    className={'drag' + (dx ? ' dragging' : '')}
                    style={{
                      transform: dx
                        ? `translateX(${dx}px) rotate(${dx / 18}deg)`
                        : undefined,
                    }}
                  >
                    <div
                      key={card.id}
                      className={
                        'deal ' +
                        (dir > 0 ? 'from-right' : dir < 0 ? 'from-left' : 'from-deck')
                      }
                    >
                      <LessonCard
                        card={card}
                        courseId={courseId}
                        flipped={flipped}
                        onFlip={flip}
                      />
                    </div>
                  </div>
                </div>
                <button
                  className="stage-nav"
                  aria-label="Следующая карта"
                  disabled={index === cards.length - 1}
                  onClick={() => move(index + 1)}
                >
                  <ChevronRight size={22} />
                </button>
              </div>
              <div className="stage-foot">
                <span className="counter" aria-live="polite">
                  {index + 1} / {cards.length}
                </span>
                <button
                  onClick={() => setFlipped((v) => !v)}
                  aria-pressed={flipped}
                >
                  <RotateCw size={15} />{' '}
                  {flipped ? 'Рубашкой вверх' : 'Перевернуть'}
                </button>
                <a
                  className="primary"
                  href={link('learn', courseId, card.moduleId, card.id)}
                  onClick={() => remember(courseId, card.id)}
                >
                  {card.state === 'partial' ? 'Продолжить' : 'Открыть урок'}
                </a>
              </div>
              <small className="keys">
                Листай карты стрелками <kbd>←</kbd> <kbd>→</kbd> или смахни. <kbd>Пробел</kbd>{' '}
                переворачивает карту, <kbd>Enter</kbd> открывает урок.
              </small>
            </section>

            <aside className="suits" aria-label="Масти колоды">
              <h2>Масти</h2>
              {modules.map((g) => {
                const active = g.index === card.moduleIndex;
                return (
                  <button
                    key={g.id}
                    className={'suit-row' + (active ? ' active' : '')}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => move(cards.indexOf(g.cards[0]))}
                  >
                    <Suit tech={g.tech} />
                    <span className="suit-text">
                      <strong>{g.name}</strong>
                      <small>{suitProgress(g)}</small>
                    </span>
                  </button>
                );
              })}
            </aside>
          </div>

          <section className="spread" aria-label="Все карты курса">
            <h2>Раскладка</h2>
            {modules.map((g, gi) => (
              <div className="spread-row" key={g.id}>
                <div className="spread-label">
                  <Suit tech={g.tech} size="sm" />
                  <span>
                    {g.name}
                    <small className="spread-count">{suitProgress(g)}</small>
                  </span>
                </div>
                <div className="fan">
                  {g.cards.map((c, ci) => (
                    <MiniCard
                      key={c.id}
                      card={c}
                      order={gi * 3 + ci}
                      current={c.id === card.id}
                      onClick={() => move(cards.indexOf(c))}
                    />
                  ))}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}

// Сравнение заголовка и условия без разметки: часто автор пишет вопрос дважды
export const plain = (s) => (s ?? '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// Вариант ответа, похожий на код (тег, селектор, свойство, выражение), показываем моноширинным
export function OptionText({ text }) {
  const t = text.trim();
  const ticked = /^`([^`]+)`$/.exec(t);
  if (ticked) return <code>{ticked[1]}</code>;
  if (/[<>{}[\];=]/.test(t) || /^[.#:]?[a-z][\w-]*(\(\))?$/i.test(t)) return <code>{t}</code>;
  return t;
}

function Exercise({ block, onPass, onFail }) {
  const ex = block.exercise,
    [selected, setSelected] = useState([]),
    [hint, setHint] = useState(ex?.hint ?? null),
    [fails, setFails] = useState(ex?.failedAttempts ?? 0);
  if (!ex) return <p>Задание ещё не заполнено.</p>;
  const multi = ex.type === 'MULTIPLE_CHOICE';
  const options = [...(ex.exerciseOptions ?? [])].sort(byPosition);
  const repeats = plain(ex.description) === plain(ex.title);
  return (
    <>
      <h3 className="task-title">{ex.title}</h3>
      {!repeats && (
        <div className="prose">
          <Md>{ex.description}</Md>
        </div>
      )}
      {hint ? (
        <details className="hint-box" open={fails === HINT_AFTER || undefined}>
          <summary>Подсказка</summary>
          <p>{hint}</p>
        </details>
      ) : (
        ex.hasHint &&
        !block.isCompleted && (
          <p className="hint-lock">
            Подсказка откроется после {HINT_AFTER}-й ошибки
            {fails > 0 && `, осталось ${HINT_AFTER - fails}`}
          </p>
        )
      )}
      {block.isCompleted ? (
        <p className="success">
          <Check size={16} /> Задание решено
        </p>
      ) : (
        <Form
          label="Проверить ответ"
          onSave={async ({ text }) => {
            if (ex.type !== 'TEXT_INPUT' && !selected.length)
              throw Error('Сначала выбери вариант ответа.');
            const answer =
              ex.type === 'TEXT_INPUT'
                ? { text: text.trim() }
                : multi
                  ? { option_ids: selected }
                  : { option_id: selected[0] };
            const res = await Api.submitAttempt(ex.id, answer);
            if (res.status === 'PASSED') {
              announceAchievements(res.newAchievements);
              await onPass(block.id);
            } else {
              onFail();
              setFails(res.failedAttempts ?? fails + 1);
              const opened = res.hint && !hint;
              if (res.hint) setHint(res.hint);
              throw Error(
                opened
                  ? 'Не совсем. Открылась подсказка — загляни в неё.'
                  : multi
                    ? 'Не совсем. Проверь, все ли верные варианты отмечены.'
                    : 'Не совсем. Попробуй ещё раз.',
              );
            }
          }}
        >
          {ex.type === 'TEXT_INPUT' ? (
            <label>
              Ответ
              <input name="text" maxLength={500} required autoComplete="off" />
            </label>
          ) : (
            <div
              role={multi ? 'group' : 'radiogroup'}
              aria-label="Варианты ответа"
            >
              {options.map((o) => (
                <label className="check" key={o.id}>
                  <input
                    type={multi ? 'checkbox' : 'radio'}
                    name={ex.id}
                    checked={selected.includes(o.id)}
                    onChange={(e) =>
                      setSelected(
                        multi
                          ? e.target.checked
                            ? [...selected, o.id]
                            : selected.filter((id) => id !== o.id)
                          : [o.id],
                      )
                    }
                  />
                  <OptionText text={o.option} />
                </label>
              ))}
            </div>
          )}
        </Form>
      )}
    </>
  );
}

export function LessonView({ c, m, l, focus }) {
  const course = useData('/course/' + c);
  return (
    <State resource={course}>
      {(data) => <LessonTable data={data} c={c} m={m} l={l} focus={focus} />}
    </State>
  );
}

function LessonTable({ data, c, m, l, focus }) {
  const { cards } = useDeck(data, c);
  const session = useSession();
  const lesson = useData(`/course/${c}/module/${m}/lesson/${l}`);
  const at = cards.findIndex((x) => x.id === l);
  const card = cards[at];
  const next = cards[at + 1];
  const stripRef = useRef(null);

  useEffect(() => {
    remember(c, l);
    stripRef.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [c, l]);

  return (
    <>
      <a className="back" href={link('learn', c)}>
        <ArrowLeft size={15} /> К колоде «{data.name}»
      </a>
      {card && (
        <div className="lesson-head">
          <span
            className="badge-card"
            aria-hidden="true"
            style={{ '--suit-bg': card.tech.bg }}
          >
            <b>{card.rank}</b>
            <Suit tech={card.tech} size="xs" />
          </span>
          <div>
            <p className="lesson-meta">
              {card.module}, карта {card.number} из {cards.length}
            </p>
            <h1 className="lesson-title">{card.name}</h1>
          </div>
        </div>
      )}
      {data.inRevision && <RevisionNote />}
      <nav className="strip" ref={stripRef} aria-label="Карты курса">
        {cards.map((x) => (
          <MiniCard
            key={x.id}
            card={x}
            courseId={c}
            current={x.id === l}
            href={link('learn', c, x.moduleId, x.id)}
          />
        ))}
      </nav>
      <State resource={lesson}>
        {(result) => (
          <BlockDeck
            key={l}
            result={result}
            c={c}
            m={m}
            l={l}
            focus={focus}
            card={card}
            next={next}
            techs={[...new Set(cards.map((x) => x.tech))]}
            onChange={async () => {
              lesson.reload();
              session.reloadReview();
              await session.reloadProgress();
            }}
          />
        )}
      </State>
    </>
  );
}

function Burst({ techs }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + Math.random() * 0.4;
        const r = 120 + Math.random() * 140;
        return {
          tech: techs[i % techs.length] ?? techOf('', i),
          x: Math.cos(a) * r,
          y: Math.sin(a) * r * 0.7 - 80,
          rot: Math.random() * 540 - 270,
          delay: Math.random() * 120,
        };
      }),
    [techs],
  );
  if (reducedMotion()) return null;
  return (
    <div className="burst" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            '--x': p.x + 'px',
            '--y': p.y + 'px',
            '--r': p.rot + 'deg',
            '--suit-bg': p.tech.bg,
            '--suit-fg': p.tech.fg,
            animationDelay: p.delay + 'ms',
          }}
        >
          {p.tech.label}
        </span>
      ))}
    </div>
  );
}

function BlockDeck({ result, c, m, l, focus, card, next, techs, onChange }) {
  const blocks = useMemo(
    () => [...(result.lesson?.lessonBlocks ?? [])].sort(byPosition),
    [result],
  );
  const [index, setIndex] = useState(() => {
    const f = blocks.findIndex((b) => b.id === focus);
    if (f >= 0) return f;
    const open = blocks.findIndex((b) => !b.isCompleted);
    return open < 0 ? 0 : open;
  });
  const [dir, setDir] = useState(0);
  const [fresh, setFresh] = useState(() => new Set());
  const [shake, setShake] = useState(0);
  const last = blocks.length;
  const go = (to) => {
    const target = Math.max(0, Math.min(last, to));
    if (target === index) return;
    setDir(target > index ? 1 : -1);
    setIndex(target);
    const top = document.querySelector('.strip');
    if (top && top.getBoundingClientRect().top < 0)
      top.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  };
  const markFresh = (id) => setFresh((s) => new Set(s).add(id));
  useKeys((e) => {
    if (e.key === 'ArrowRight') go(index + 1);
    else if (e.key === 'ArrowLeft') go(index - 1);
  });
  useEffect(() => {
    if (!shake) return;
    const t = setTimeout(() => setShake(0), 450);
    return () => clearTimeout(t);
  }, [shake]);

  if (!blocks.length) return <Empty>В этом уроке пока нет материалов.</Empty>;

  const b = blocks[index];
  const tech = card?.tech ?? techOf('', 0);
  const completed = blocks.filter((x) => x.isCompleted || fresh.has(x.id)).length;
  const allDone = completed === blocks.length;
  const isDone = b && (b.isCompleted || fresh.has(b.id));

  return (
    <div className="bdeck">
      <div
        key={index}
        className={
          'bcard deal ' +
          (dir > 0 ? 'from-right' : dir < 0 ? 'from-left' : 'from-deck') +
          (shake ? ' shake' : '')
        }
        style={{ '--suit-bg': tech.bg }}
      >
        {b ? (
          <>
            <div className="bcard-top">
              <span className="bcard-type">
                <Suit tech={tech} size="xs" />
                {b.type === 'TEXT' ? 'Материал' : 'Задание'}
              </span>
              <span className="bcard-right">
                {isDone && (
                  <span
                    className={'stamp' + (fresh.has(b.id) ? ' fresh' : '')}
                    aria-hidden="true"
                  >
                    {b.type === 'TEXT' ? 'прочитано' : 'верно'}
                  </span>
                )}
                <span className="bcard-count">
                  {index + 1} / {blocks.length}
                </span>
              </span>
            </div>
            {b.type === 'TEXT' ? (
              <>
                <div className="prose">
                  <Md>{b.content}</Md>
                </div>
                {!isDone && (
                  <Form
                    label="Прочитано, дальше"
                    onSave={async () => {
                      const res = await Api.completeTextBlock(c, m, l, b.id);
                      announceAchievements(res?.newAchievements);
                      markFresh(b.id);
                      onChange();
                      setTimeout(() => go(index + 1), reducedMotion() ? 0 : 550);
                    }}
                  />
                )}
              </>
            ) : (
              <Exercise
                block={{ ...b, isCompleted: isDone }}
                onPass={async (id) => {
                  markFresh(id);
                  await onChange();
                }}
                onFail={() => setShake((n) => n + 1)}
              />
            )}
          </>
        ) : (
          <div className="finale">
            {allDone && fresh.size > 0 && <Burst techs={techs} />}
            <h2>
              {allDone
                ? 'Карта собрана'
                : `Пройдено ${completed} из ${blocks.length}`}
            </h2>
            <p>
              {allDone
                ? 'Все материалы прочитаны, задания решены.'
                : 'Чтобы закрыть карту, вернись к оставшимся карточкам.'}
            </p>
            {!allDone && (
              <button
                onClick={() =>
                  go(blocks.findIndex((x) => !x.isCompleted && !fresh.has(x.id)))
                }
              >
                К первой незакрытой карточке
              </button>
            )}
            {next ? (
              <a
                className="next-card"
                href={link('learn', c, next.moduleId, next.id)}
                style={{ '--suit-bg': next.tech.bg }}
              >
                <span className="next-face" aria-hidden="true">
                  <b>{next.rank}</b>
                  <Suit tech={next.tech} size="xs" />
                </span>
                <span>
                  <small>Следующая карта</small>
                  <strong>{next.name}</strong>
                </span>
                <ArrowRight size={18} />
              </a>
            ) : (
              <a className="primary" href={link('learn', c)}>
                Вернуться к колоде
              </a>
            )}
          </div>
        )}
      </div>

      <div className="bnav">
        <button onClick={() => go(index - 1)} disabled={index === 0}>
          <ChevronLeft size={16} /> Назад
        </button>
        <div className="dots" aria-label="Карточки урока">
          {blocks.map((x, i) => (
            <button
              key={x.id}
              aria-current={i === index ? 'step' : undefined}
              aria-label={`Карточка ${i + 1}${
                x.isCompleted || fresh.has(x.id) ? ', пройдена' : ''
              }`}
              className={
                'dot' +
                (x.isCompleted || fresh.has(x.id) ? ' done' : '') +
                (x.type === 'EXERCISE' ? ' task' : '')
              }
              onClick={() => go(i)}
            />
          ))}
          <button
            aria-current={index === last ? 'step' : undefined}
            aria-label="Итог урока"
            className="dot end"
            onClick={() => go(last)}
          />
        </div>
        <button
          className={isDone ? 'primary' : ''}
          onClick={() => go(index + 1)}
          disabled={index === last}
        >
          Дальше <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function DeckFan({ name, index = 0 }) {
  const tech = techOf(name, index);
  return (
    <span className="fan3" aria-hidden="true">
      <span className="f1">
        <b>A</b>
      </span>
      <span className="f2">
        <b>K</b>
      </span>
      <span className="f3" style={{ '--suit-bg': tech.bg, '--suit-fg': tech.fg }}>
        <Suit tech={tech} size="md" />
      </span>
    </span>
  );
}
