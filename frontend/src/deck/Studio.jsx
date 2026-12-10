import React, { useEffect, useMemo, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bold,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Code,
  Pencil,
  SquareCode,
  Tag as TagIcon,
  Search,
  Eye,
  FileText,
  Heading2,
  Image as ImageIcon,
  Info,
  List,
  ListChecks,
  ListTree,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Undo2,
  X,
} from 'lucide-react';
import { Api } from '../api/endpoints.js';
import {
  LIMITS,
  emptyExercise,
  isChoice,
  optionsOf,
  payloadOf,
  validate,
} from '../components/LessonEditor.jsx';
import { DeleteButton } from '../components/ui.jsx';
import { useSession } from '../lib/session.jsx';
import {
  Empty,
  Form,
  PageHead,
  State,
  go,
  link,
  mutate,
  statuses,
  useData,
} from './common.jsx';
import { rankOf, Suit } from './Deck.jsx';
import { DeckBox } from './Study.jsx';
import { moduleTech, techOf } from './tech.js';
import { StudioAchievements } from './StudioAchievements.jsx';
import { StudioStats } from './StudioStats.jsx';
import { DragHandle, moveItem, useDragSort } from './dragSort.jsx';

const byPos = (a, b) => (a.position ?? 0) - (b.position ?? 0);
const sorted = (items) => [...(items ?? [])].sort(byPos);
const nextPos = (items) =>
  Math.max(0, ...(items ?? []).map((x) => x.position)) + 1;
const pr = new Intl.PluralRules('ru');
const plural = (n, one, few, many) =>
  `${n} ${{ one, few, many, other: many }[pr.select(n)]}`;

function Count({ value, max }) {
  const n = value.length;
  if (n < max * 0.8) return null;
  return (
    <small className={'count' + (n >= max ? ' full' : '')} aria-live="polite">
      {n} / {max}
    </small>
  );
}

const tagLoaders = {};

const unsaved = { current: false };
function guard(e) {
  if (
    unsaved.current &&
    !window.confirm('В шаге есть несохранённые правки. Уйти без сохранения?')
  )
    e.preventDefault();
  else unsaved.current = false;
}

function StatusPill({ status }) {
  return (
    <span className={'status-pill s-' + status.toLowerCase()}>
      {statuses[status] ?? status}
    </span>
  );
}

function IconButton({ label, icon: Icon, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      className={'icon-btn' + (danger ? ' danger' : '')}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon size={16} />
    </button>
  );
}

function InlineName({ value, min = 2, max = 120, onSave, big, label }) {
  const [text, setText] = useState(value);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  useEffect(() => setText(value), [value]);
  async function commit() {
    const next = text.trim();
    if (next === value) return;
    if (next.length < min) {
      setState('error');
      setError(`Минимум ${min} символа`);
      return;
    }
    setState('busy');
    try {
      await onSave(next);
      setState('saved');
      setError('');
    } catch (e) {
      setState('error');
      setError(e.message);
    }
  }
  return (
    <span className={'inline-name' + (big ? ' big' : '') + ' ' + state}>
      <input
        aria-label={label}
        value={text}
        maxLength={max}
        onChange={(e) => {
          setText(e.target.value);
          setState('idle');
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            setText(value);
            setState('idle');
          }
        }}
      />
      {state === 'error' && (
        <small className="error" role="alert">
          {error}
        </small>
      )}
    </span>
  );
}

function AddInline({ placeholder, label, min, onAdd }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    const name = text.trim();
    if (name.length < min) {
      setError(`Название — минимум ${min} символа.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onAdd(name);
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="add-inline" onSubmit={submit}>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={120}
        disabled={busy}
      />
      <button disabled={busy}>
        <Plus size={16} /> {busy ? 'Добавляем…' : label}
      </button>
      {error && (
        <small className="error" role="alert">
          {error}
        </small>
      )}
    </form>
  );
}

const canDelete = (session, c) =>
  session.isAdmin ||
  (c.authorId === session.user?.id &&
    ['DRAFT', 'CHANGES_REQUESTED'].includes(c.status)) ||
  (!c.authorId && ['DRAFT', 'CHANGES_REQUESTED'].includes(c.status));

export function StudioList({ all = false }) {
  const session = useSession();
  const courses = useData(all ? '/course/all' : '/course/mine');
  const [q, setQ] = useState('');
  const date = (d) => new Date(d).toLocaleDateString('ru');
  return (
    <>
      <PageHead section="Студия автора" title={all ? 'Все курсы' : 'Мои курсы'}>
        <a className="primary" href={link('studio', 'new')}>
          <Plus size={16} /> Создать курс
        </a>
      </PageHead>
      {session.isAdmin && (
        <nav className="studio-tabs" aria-label="Какие курсы показать">
          <a href={link('studio')} aria-current={!all ? 'page' : undefined}>
            Мои курсы
          </a>
          <a href={link('studio', 'all')} aria-current={all ? 'page' : undefined}>
            Все курсы платформы
          </a>
        </nav>
      )}
      <State resource={courses}>
        {(items) => {
          const shown = items.filter((c) =>
            c.name.toLowerCase().includes(q.trim().toLowerCase()),
          );
          return (
            <>
              {items.length > 5 && (
                <label className="search studio-search">
                  <Search size={16} />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Найти курс по названию"
                    aria-label="Найти курс по названию"
                  />
                </label>
              )}
              {shown.length ? (
                <ul className="studio-list">
                  {shown.map((c, i) => (
                    <li key={c.id}>
                      <Suit tech={techOf(c.name, i)} size="sm" />
                      <a className="sl-name" href={link('studio', c.id)}>
                        <strong>{c.name}</strong>
                        <small>
                          {[
                            all && c.user?.name,
                            c.updatedAt && 'изменён ' + date(c.updatedAt),
                            c.publishedAt &&
                              c.status !== 'PUBLISHED' &&
                              'ученики продолжают проходить',
                            c._count?.enrollments > 0 &&
                              plural(c._count.enrollments, 'ученик', 'ученика', 'учеников'),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </small>
                      </a>
                      <StatusPill status={c.status} />
                      <span className="sl-actions">
                        <a className="outline small" href={link('studio', c.id)}>
                          <Pencil size={15} /> Редактировать
                        </a>
                        {canDelete(session, c) && (
                          <DeleteButton
                            label={`Удалить курс «${c.name}»`}
                            what={`курс «${c.name}» со всеми модулями, уроками и прогрессом учеников`}
                            onDelete={async () => {
                              await Api.deleteCourse(c.id);
                              courses.reload();
                            }}
                          >
                            <Trash2 size={15} />
                          </DeleteButton>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>
                  {q
                    ? 'Курсов с таким названием нет.'
                    : all
                      ? 'На платформе пока нет курсов.'
                      : 'Здесь появятся твои курсы. Начни с кнопки «Создать курс».'}
                </Empty>
              )}
            </>
          );
        }}
      </State>
    </>
  );
}

function AboutForm({ course, label, onSave, counts }) {
  const [name, setName] = useState(course?.name ?? '');
  const [description, setDescription] = useState(course?.description ?? '');
  return (
    <div className="about-grid">
      <Form
        label={label}
        onSave={(data) => {
          if (!data.name.trim()) throw Error('Заполни название курса.');
          if (data.name.trim().length < 2) throw Error('Название курса — от 2 до 50 символов.');
          if (!data.description.trim()) throw Error('Заполни описание курса.');
          return onSave({ name: data.name.trim(), description: data.description.trim() });
        }}
      >
        <label>
          Название курса
          <input
            name="name"
            required
            minLength={2}
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <small className="hint">
            Видно на коробке колоды. Технологию в названии (HTML, CSS, C++…) мы
            узнаем и подберём масть. {name.length}/50
          </small>
        </label>
        <label>
          Описание
          <textarea
            name="description"
            rows={6}
            required
            maxLength={4000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <small className="hint">
            Чему научится ученик и что соберёт в конце. Первые строки видны на
            полке.
          </small>
          <Count value={description} max={4000} />
        </label>
      </Form>
      <aside className="about-preview" aria-label="Так курс выглядит на полке">
        <small>Так колода будет стоять на полке</small>
        <div className="mini-shelf">
          <DeckBox
            preview
            course={{
              id: course?.id ?? 'new',
              name: name || 'Название курса',
              description,
              moduleCount: counts?.modules ?? 0,
              lessonCount: counts?.lessons ?? 0,
            }}
          />
        </div>
      </aside>
    </div>
  );
}

export function NewCourse() {
  return (
    <>
      <a className="back" href={link('studio')}>
        <ArrowLeft size={15} /> Мои курсы
      </a>
      <PageHead section="Студия автора" title="Новый курс" />
      <section className="studio-card">
        <AboutForm
          label="Создать курс и перейти к программе"
          onSave={async (data) => {
            const c = await Api.createCourse(data);
            go('studio', c.id, 'program');
          }}
        />
      </section>
    </>
  );
}

export function Editor({ path }) {
  const [, id, section, lessonId, step] = path;
  const data = useData('/course/' + id + '/editor');
  const pending = data.data?.status === 'PENDING_REVIEW';
  // Нейросеть проверяет курс в фоне — перезапрашиваем курс, пока не придёт итог
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(data.reload, 5000);
    return () => clearInterval(timer);
  }, [pending]);
  return (
    <State resource={data}>
      {(course) => (
        <EditorShell
          course={course}
          section={section}
          lessonId={lessonId}
          step={step}
          refresh={data.reload}
        />
      )}
    </State>
  );
}

function EditorShell({ course, section, lessonId, step, refresh }) {
  const session = useSession();
  const id = course.id;
  const base = 'studio';
  const editable = ['DRAFT', 'CHANGES_REQUESTED'].includes(course.status);
  const modules = useMemo(
    () =>
      sorted(course.modules).map((m, i) => ({
        ...m,
        tech: moduleTech(m, i),
        lessons: sorted(m.lessons).map((l) => ({
          ...l,
          lessonBlocks: sorted(l.lessonBlocks),
        })),
      })),
    [course],
  );
  const issues = course.readinessIssues ?? [];
  const aiCritical = editable
    ? (course.aiReport?.issues ?? []).filter((i) => i.severity === 'critical').length
    : 0;
  const nav = editable
      ? [
          ['about', 'Описание', Info],
          ['program', 'Программа', ListTree],
          ['achievements', 'Ачивки', Trophy],
          ['students', 'Ученики', Users],
          ['publish', 'Публикация', Send],
        ]
      : [
          ['preview', 'Предпросмотр', Eye],
          ['achievements', 'Ачивки', Trophy],
          ['students', 'Ученики', Users],
          ['publish', 'Статус', Send],
        ];
  const current =
    section === 'lesson' && editable
      ? 'lesson'
      : nav.some((n) => n[0] === section)
        ? section
        : nav[0][0];
  const lessons = modules.flatMap((m) =>
    m.lessons.map((l, li) => ({ m, l, rank: rankOf(li + 1) })),
  );
  const counts = {
    modules: modules.length,
    lessons: lessons.length,
    steps: lessons.reduce((n, x) => n + x.l.lessonBlocks.length, 0),
  };

  return (
    <>
      <a className="back" href={link('studio')}>
        <ArrowLeft size={15} /> Мои курсы
      </a>
      {course.publishedAt && course.status !== 'PUBLISHED' && (
        <div className="notice revision-note">
          Курс на доработке. Ученики, которые уже начали его, продолжают проходить и сразу видят
          изменения. Новые ученики увидят курс после повторной проверки.
        </div>
      )}
      {course.reviewComment && editable && (
        <div className="notice">
          <strong>Итог проверки:</strong> {course.reviewComment}
          {current !== 'publish' && course.aiReport && (
            <>
              {' '}
              <a href={link(base, id, 'publish')}>Открыть отчёт</a>
            </>
          )}
        </div>
      )}
      <div className="studio">
        <aside className="studio-side" aria-label="Разделы курса">
          <div className="side-course">
            <Suit tech={techOf(course.name)} size="sm" />
            <div>
              <strong>{course.name}</strong>
              <StatusPill status={course.status} />
            </div>
          </div>
          <nav className="side-nav">
            {nav.map(([key, title, Icon]) => (
              <a
                key={key}
                href={link(base, id, key)}
                aria-current={current === key ? 'page' : undefined}
                onClick={guard}
              >
                <Icon size={17} />
                {title}
                {key === 'publish' && editable && issues.length + aiCritical > 0 && (
                  <span className="side-count" title="Что исправить">
                    {issues.length + aiCritical}
                  </span>
                )}
              </a>
            ))}
          </nav>
          {editable && (
            <div className="side-tree">
              <h3>Уроки</h3>
              {modules.map((m) => (
                <div key={m.id} className="tree-module">
                  <div className="tree-module-name">
                    <Suit tech={m.tech} size="xs" />
                    <span>{m.name}</span>
                  </div>
                  {m.lessons.map((l, li) => (
                    <a
                      key={l.id}
                      href={link(base, id, 'lesson', l.id)}
                      aria-current={lessonId === l.id ? 'page' : undefined}
                      onClick={guard}
                    >
                      <span className="tree-rank">{rankOf(li + 1)}</span>
                      <span className="tree-title">{l.name}</span>
                      <small>{l.lessonBlocks.length}</small>
                    </a>
                  ))}
                  {!m.lessons.length && (
                    <small className="tree-empty">уроков пока нет</small>
                  )}
                </div>
              ))}
              <a
                className="tree-add"
                href={link(base, id, 'program')}
                onClick={guard}
              >
                <Plus size={15} /> Модуль или урок
              </a>
            </div>
          )}
        </aside>

        <section className="studio-main">
          {current === 'about' && (
            <section className="studio-card">
              <header className="studio-head">
                <h2>Описание курса</h2>
              </header>
              <AboutForm
                course={course}
                counts={counts}
                label="Сохранить"
                onSave={async (body) => {
                  await Api.updateCourse(id, body);
                  refresh();
                }}
              />
              <details className="danger-zone">
                <summary>Удалить курс</summary>
                <p>
                  Курс удалится вместе со всеми модулями, уроками и заданиями.
                </p>
                <DeleteButton
                  what="курс и все его материалы"
                  onDelete={async () => {
                    await Api.deleteCourse(id);
                    go('studio', session.isAdmin ? 'all' : undefined);
                  }}
                >
                  Удалить курс навсегда
                </DeleteButton>
              </details>
            </section>
          )}
          {current === 'program' && (
            <Program
              courseId={id}
              modules={modules}
              base={base}
              refresh={refresh}
            />
          )}
          {current === 'lesson' && (
            <LessonStudio
              courseId={id}
              base={base}
              lessons={lessons}
              lessonId={lessonId}
              step={step}
              refresh={refresh}
            />
          )}
          {current === 'publish' && (
            <Publish
              course={course}
              editable={editable}
              issues={issues}
              counts={counts}
              modules={modules}
              refresh={refresh}
              admin={session.isAdmin}
              owner={session.isAdmin || course.authorId === session.user?.id}
            />
          )}
          {current === 'preview' && <Preview course={course} modules={modules} />}
          {current === 'achievements' && (
            <StudioAchievements courseId={id} editable={editable} />
          )}
          {current === 'students' && <StudioStats courseId={id} />}
        </section>
      </div>
    </>
  );
}

function Program({ courseId, modules, base, refresh }) {
  const run = async (fn) => {
    await fn();
    refresh();
  };
  const listRef = useRef(null);
  const sort = useDragSort(listRef, (from, to) =>
    run(() =>
      moveItem(modules, from, to, (x, position) =>
        Api.updateModule(courseId, x.id, { position }),
      ),
    ),
  );
  return (
    <section className="studio-card">
      <header className="studio-head">
        <h2>Программа</h2>
      </header>
      {modules.length > 1 && (
        <p className="muted prog-hint">
          <GripVertical size={14} aria-hidden="true" />
          Порядок модулей и уроков меняется перетаскиванием за эту ручку.
        </p>
      )}
      <div ref={listRef}>
        {modules.map((m, mi) => (
          <ProgramModule
            key={m.id}
            courseId={courseId}
            module={m}
            base={base}
            run={run}
            rowProps={sort.item(mi, 'prog-module')}
            handle={
              modules.length > 1
                ? sort.handle(mi, modules.length, `Модуль «${m.name}»`)
                : null
            }
          />
        ))}
      </div>
      {!modules.length && (
        <Empty>
          Программа пустая. Добавь первый модуль — например, «Основы HTML».
        </Empty>
      )}
      <div className="prog-add-module">
        <AddInline
          placeholder="Название нового модуля"
          label="Модуль"
          min={3}
          onAdd={(name) =>
            run(() =>
              Api.createModule(courseId, { name, position: nextPos(modules) }),
            )
          }
        />
      </div>
    </section>
  );
}

function ProgramModule({ courseId, module: m, base, run, rowProps, handle }) {
  const listRef = useRef(null);
  const sort = useDragSort(listRef, (from, to) =>
    run(() =>
      moveItem(m.lessons, from, to, (x, position) =>
        Api.updateLesson(courseId, m.id, x.id, { position }),
      ),
    ),
  );
  return (
    <section {...rowProps}>
      <header>
        {handle && <DragHandle {...handle} />}
        <Suit tech={m.tech} size="sm" />
        <InlineName
          label="Название модуля"
          value={m.name}
          min={3}
          onSave={(name) => run(() => Api.updateModule(courseId, m.id, { name }))}
        />
        <span className="prog-tools">
          <DeleteButton
            label="Удалить модуль"
            what={`модуль «${m.name}» со всеми уроками`}
            onDelete={() => run(() => Api.deleteModule(courseId, m.id))}
          >
            <Trash2 size={16} />
          </DeleteButton>
        </span>
      </header>
      <ol className="prog-lessons" ref={listRef}>
        {m.lessons.map((l, li) => (
          <li key={l.id} {...sort.item(li)}>
            {m.lessons.length > 1 && (
              <DragHandle
                {...sort.handle(li, m.lessons.length, `Урок «${l.name}»`)}
              />
            )}
            <span className="prog-rank">{rankOf(li + 1)}</span>
            <InlineName
              label="Название урока"
              value={l.name}
              onSave={(name) =>
                run(() => Api.updateLesson(courseId, m.id, l.id, { name }))
              }
            />
            <small className="prog-steps">
              {plural(l.lessonBlocks.length, 'шаг', 'шага', 'шагов')}
            </small>
            <a className="outline small" href={link(base, courseId, 'lesson', l.id)}>
              Шаги <ArrowRight size={14} />
            </a>
            <span className="prog-tools">
              <DeleteButton
                label="Удалить урок"
                what={`урок «${l.name}»`}
                onDelete={() => run(() => Api.deleteLesson(courseId, m.id, l.id))}
              >
                <Trash2 size={16} />
              </DeleteButton>
            </span>
          </li>
        ))}
      </ol>
      <AddInline
        placeholder="Название нового урока"
        label="Урок"
        min={2}
        onAdd={(name) =>
          run(() =>
            Api.createLesson(courseId, m.id, {
              name,
              description: '',
              position: nextPos(m.lessons),
            }),
          )
        }
      />
    </section>
  );
}

function LessonStudio({ courseId, base, lessons, lessonId, step, refresh }) {
  const at = lessons.findIndex((x) => x.l.id === lessonId);
  if (at < 0)
    return (
      <section className="studio-card">
        <Empty>
          Урок не найден. <a href={link(base, courseId, 'program')}>К программе</a>
        </Empty>
      </section>
    );
  const { m, l, rank } = lessons[at];
  const blocks = l.lessonBlocks;
  const ids = { c: courseId, m: m.id, l: l.id };
  const creating = step === 'new-text' || step === 'new-task' ? step : null;
  const index = creating
    ? -1
    : Math.min(Math.max(Number(step) || 1, 1), blocks.length) - 1;
  const block = blocks[index];
  const stepLink = (s) => link(base, courseId, 'lesson', l.id, String(s));
  const prev = lessons[at - 1],
    next = lessons[at + 1];

  const loadTagsFor = (b) =>
    b.exercise?.id
      ? (tagLoaders[b.id] ??= () =>
          Api.exerciseForEditor(ids.c, ids.m, ids.l, b.id, b.exercise.id).then((ex) =>
            (ex.tags ?? []).map((t) => t.id),
          ))
      : undefined;

  async function moveStep(from, to) {
    await moveItem(blocks, from, to, (x, position) =>
      Api.updateBlock(ids.c, ids.m, ids.l, x.id, { position }),
    );
    refresh();
    location.hash = stepLink(to + 1);
  }

  return (
    <section className="studio-card lesson-studio">
      <header className="studio-head">
        <div className="kicker">
          <Suit tech={m.tech} size="xs" /> {m.name} · карта {rank}
        </div>
        <InlineName
          big
          label="Название урока"
          value={l.name}
          onSave={async (name) => {
            await Api.updateLesson(ids.c, ids.m, ids.l, { name });
            refresh();
          }}
        />
        <LessonDescription
          key={l.id}
          value={l.description}
          onSave={async (description) => {
            await Api.updateLesson(ids.c, ids.m, ids.l, { description });
            refresh();
          }}
        />
      </header>

      <nav className="steps" aria-label="Шаги урока">
        {blocks.map((b, i) => {
          const empty =
            b.type === 'TEXT' ? !b.content?.trim() : !b.exercise?.title;
          const Icon = b.type === 'TEXT' ? FileText : ListChecks;
          return (
            <a
              key={b.id}
              href={stepLink(i + 1)}
              onClick={guard}
              className={'step-tile ' + b.type.toLowerCase() + (empty ? ' empty' : '')}
              aria-current={i === index ? 'step' : undefined}
              aria-label={`Шаг ${i + 1}: ${b.type === 'TEXT' ? 'теория' : 'задание'}${empty ? ', не заполнен' : ''}`}
              title={b.type === 'TEXT' ? 'Теория' : b.exercise?.title || 'Задание'}
            >
              <Icon size={17} />
              <span>{i + 1}</span>
            </a>
          );
        })}
        <a
          className="step-add"
          href={stepLink('new-text')}
          onClick={guard}
          aria-current={creating === 'new-text' ? 'step' : undefined}
        >
          <Plus size={15} /> Теория
        </a>
        <a
          className="step-add"
          href={stepLink('new-task')}
          onClick={guard}
          aria-current={creating === 'new-task' ? 'step' : undefined}
        >
          <Plus size={15} /> Задание
        </a>
      </nav>

      {creating === 'new-text' && (
        <TextStep
          key="new-text"
          title={`Новый шаг ${blocks.length + 1} · теория`}
          onSave={async (content) => {
            await Api.createBlock(ids.c, ids.m, ids.l, {
              type: 'TEXT',
              position: nextPos(blocks),
              content,
            });
            refresh();
            location.hash = stepLink(blocks.length + 1);
          }}
        />
      )}
      {creating === 'new-task' && (
        <TaskStep
          key="new-task"
          title={`Новый шаг ${blocks.length + 1} · задание`}
          onSave={async (form) => {
            const created = await Api.createBlock(ids.c, ids.m, ids.l, {
              type: 'EXERCISE',
              position: nextPos(blocks),
            });
            try {
              const ex = await Api.createExercise(ids.c, ids.m, ids.l, created.id, {
                ...payloadOf(form, true),
                ...(form.tagIds?.length ? { tagIds: form.tagIds } : {}),
              });
              if (isChoice(form.type))
                await Api.saveOptions(ids.c, ids.m, ids.l, created.id, ex.id, optionsOf(form));
            } catch (e) {
              await Api.deleteBlock(ids.c, ids.m, ids.l, created.id).catch(() => {});
              throw e;
            }
            refresh();
            location.hash = stepLink(blocks.length + 1);
          }}
        />
      )}
      {!creating && !block && (
        <Empty>
          В уроке пока нет шагов. Начни с теории, а затем добавь задание на
          проверку.
        </Empty>
      )}
      {!creating && block && (
        <div className="step-frame">
          <div className="step-bar">
            <span>
              Шаг {index + 1} из {blocks.length} ·{' '}
              {block.type === 'TEXT' ? 'теория' : 'задание'}
            </span>
            <span className="prog-tools">
              <IconButton
                label="Сдвинуть шаг левее"
                icon={ChevronLeft}
                disabled={index === 0}
                onClick={() => moveStep(index, index - 1)}
              />
              <IconButton
                label="Сдвинуть шаг правее"
                icon={ChevronRight}
                disabled={index === blocks.length - 1}
                onClick={() => moveStep(index, index + 1)}
              />
              <DeleteButton
                label="Удалить шаг"
                what={
                  block.type === 'EXERCISE'
                    ? 'шаг с заданием вместе с попытками учеников'
                    : 'шаг с теорией'
                }
                onDelete={async () => {
                  await Api.deleteBlock(ids.c, ids.m, ids.l, block.id);
                  unsaved.current = false;
                  refresh();
                  location.hash = stepLink(Math.max(1, index));
                }}
              >
                <Trash2 size={16} />
              </DeleteButton>
            </span>
          </div>
          {block.type === 'TEXT' ? (
            <TextStep
              key={block.id}
              initial={block.content ?? ''}
              onSave={async (content) => {
                await Api.updateBlock(ids.c, ids.m, ids.l, block.id, { content });
                refresh();
              }}
            />
          ) : (
            <TaskStep
              key={block.id}
              exercise={block.exercise}
              loadTags={loadTagsFor(block)}
              onSave={async (form) => {
                const ex = block.exercise;
                if (ex?.id) {
                  const optionsFirst =
                    isChoice(form.type) &&
                    (ex.type === form.type ||
                      (ex.type === 'MULTIPLE_CHOICE' && form.type === 'SINGLE_CHOICE'));
                  const saveOpts = () =>
                    Api.saveOptions(ids.c, ids.m, ids.l, block.id, ex.id, optionsOf(form));
                  if (optionsFirst) await saveOpts();
                  await Api.updateExercise(ids.c, ids.m, ids.l, block.id, ex.id, {
                    ...payloadOf(form, false),
                    ...(form.tagIds ? { tagIds: form.tagIds } : {}),
                  });
                  if (isChoice(form.type) && !optionsFirst) await saveOpts();
                } else {
                  const created = await Api.createExercise(ids.c, ids.m, ids.l, block.id, {
                    ...payloadOf(form, true),
                    ...(form.tagIds?.length ? { tagIds: form.tagIds } : {}),
                  });
                  if (isChoice(form.type))
                    await Api.saveOptions(ids.c, ids.m, ids.l, block.id, created.id, optionsOf(form));
                }
                refresh();
              }}
            />
          )}
        </div>
      )}

      <footer className="lesson-pager">
        {prev ? (
          <a href={link(base, courseId, 'lesson', prev.l.id)} onClick={guard}>
            <ArrowLeft size={15} /> {prev.l.name}
          </a>
        ) : (
          <span />
        )}
        {next && (
          <a href={link(base, courseId, 'lesson', next.l.id)} onClick={guard}>
            {next.l.name} <ArrowRight size={15} />
          </a>
        )}
      </footer>
    </section>
  );
}

function LessonDescription({ value, onSave }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(value ?? '');
  if (!open)
    return (
      <button type="button" className="lesson-desc" onClick={() => setOpen(true)}>
        {value?.trim() ? value : 'Добавить короткое описание урока — его видно на обороте карты'}
      </button>
    );
  return (
    <Form
      label="Сохранить описание"
      onSave={async ({ description }) => {
        await onSave(description.trim());
        setOpen(false);
      }}
      secondary={
        <button type="button" onClick={() => setOpen(false)}>
          Отмена
        </button>
      }
    >
      <label>
        Описание урока
        <textarea
          name="description"
          rows={3}
          maxLength={4000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <Count value={text} max={4000} />
      </label>
    </Form>
  );
}

function useStepSave(dirty, onSave) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    unsaved.current = dirty;
    if (dirty) setSaved(false);
    return () => {
      unsaved.current = false;
    };
  }, [dirty]);
  async function save(...args) {
    setBusy(true);
    setError('');
    try {
      await onSave(...args);
      setSaved(true);
      unsaved.current = false;
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const footer = (label, onClick) => (
    <div className={'step-save' + (dirty ? ' dirty' : '')}>
      <button className="primary" type="button" disabled={busy || !dirty} onClick={onClick}>
        {busy ? 'Сохраняем…' : label}
      </button>
      {error ? (
        <span className="error" role="alert">
          {error}
        </span>
      ) : dirty ? (
        <span className="muted">Есть несохранённые правки</span>
      ) : saved ? (
        <span className="success">
          <CheckCircle2 size={15} /> Сохранено
        </span>
      ) : null}
    </div>
  );
  return { save, footer, busy };
}

const TOOLS = [
  ['Заголовок', Heading2, '## ', '', 'Заголовок', true],
  ['Жирный', Bold, '**', '**', 'текст', false],
  ['Код в строке', Code, '`', '`', 'код', false],
  ['Блок кода', SquareCode, '```html\n', '\n```', '<p>Пример</p>', true],
  ['Список', List, '- ', '', 'пункт', true],
  ['Картинка', ImageIcon, '![', '](/illustrations/имя-файла.png)', 'что на картинке', true],
];

function TextStep({ initial = '', title, onSave }) {
  const [text, setText] = useState(initial);
  const [tab, setTab] = useState('write');
  const area = useRef(null);
  const dirty = text !== initial && text.trim() !== '';
  const { save, footer } = useStepSave(dirty, onSave);
  function insert(before, after, sample, ownLine) {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const chosen = text.slice(s, e) || sample;
    const lineStart = ownLine && s > 0 && text[s - 1] !== '\n' ? '\n' : '';
    const lineEnd = ownLine && e < text.length && text[e] !== '\n' ? '\n' : '';
    const next = text.slice(0, s) + lineStart + before + chosen + after + lineEnd + text.slice(e);
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = s + lineStart.length + before.length;
      el.setSelectionRange(pos, pos + chosen.length);
    });
  }
  return (
    <div className="text-step">
      {title && <h3 className="step-title">{title}</h3>}
      <div className="md-editor" data-tab={tab}>
        <div className="md-toolbar">
          {TOOLS.map(([label, Icon, b, a, sample, ownLine]) => (
            <IconButton key={label} label={label} icon={Icon} onClick={() => insert(b, a, sample, ownLine)} />
          ))}
          <details className="md-help">
            <summary>Шпаргалка</summary>
            <MarkdownHelp />
          </details>
          <span className="md-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'write'} onClick={() => setTab('write')}>
              Текст
            </button>
            <button type="button" role="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')}>
              Предпросмотр
            </button>
          </span>
        </div>
        <div className="md-panes">
          <textarea
            ref={area}
            aria-label="Текст шага в Markdown"
            value={text}
            maxLength={40000}
            onChange={(e) => setText(e.target.value)}
            placeholder={'## Заголовок\n\nОбъясни тему простыми словами. Код — в обратных кавычках.'}
            spellCheck
          />
          <div className="md-preview prose" aria-label="Предпросмотр">
            {text.trim() ? <Markdown>{text}</Markdown> : <p className="muted">Здесь появится текст шага.</p>}
          </div>
        </div>
      </div>
      <Count value={text} max={40000} />
      {footer(title ? 'Добавить шаг' : 'Сохранить шаг', () => save(text))}
    </div>
  );
}

function TagPicker({ value, onChange, disabled, note }) {
  const list = useData('/tag');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const all = list.data ?? [];
  const selected = value.map((id) => all.find((t) => t.id === id)).filter(Boolean);
  async function add() {
    const name = q.trim().replace(/^#/, '');
    if (!name) return;
    if (name.length > 100) return setError('Тег — максимум 100 символов.');
    if (value.length >= 50) return setError('У задания может быть не больше 50 тегов.');
    setError('');
    const found = all.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (found) {
      if (!value.includes(found.id)) onChange([...value, found.id]);
      setQ('');
      return;
    }
    setBusy(true);
    try {
      const created = await mutate('/tag', 'POST', { name });
      list.reload();
      onChange([...value, created.id]);
      setQ('');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="tag-picker">
      <label htmlFor="tag-input">Теги</label>
      <small className="hint">
        По тегам считаются ошибки ученика: чем чаще он ошибается в теме, тем чаще видит её карточки на повторении.
      </small>
      <div className="tag-box">
        {selected.map((t) => (
          <span className="tag-chip" key={t.id}>
            <TagIcon size={12} /> {t.name}
            <button
              type="button"
              aria-label={`Убрать тег ${t.name}`}
              disabled={disabled}
              onClick={() => onChange(value.filter((id) => id !== t.id))}
            >
              <X size={13} />
            </button>
          </span>
        ))}
        <input
          id="tag-input"
          list="tag-options"
          value={q}
          maxLength={100}
          disabled={disabled || busy}
          placeholder={selected.length ? 'Ещё тег' : 'Например: flexbox'}
          onChange={(e) => {
            setQ(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add();
            }
            if (e.key === 'Backspace' && !q && value.length) onChange(value.slice(0, -1));
          }}
        />
        <datalist id="tag-options">
          {all
            .filter((t) => !value.includes(t.id))
            .map((t) => (
              <option key={t.id} value={t.name} />
            ))}
        </datalist>
        <button type="button" className="small" disabled={disabled || busy || !q.trim()} onClick={add}>
          <Plus size={14} /> {busy ? 'Создаём…' : 'Добавить'}
        </button>
      </div>
      {(error || note) && (
        <small className={error ? 'error' : 'hint'} role={error ? 'alert' : undefined}>
          {error || note}
        </small>
      )}
    </div>
  );
}

function MarkdownHelp() {
  const rows = [
    ['## Заголовок', 'заголовок раздела'],
    ['**жирный**, *курсив*', 'выделение'],
    ['`<p>`', 'код в строке'],
    ['```html … ```', 'блок кода на нескольких строках'],
    ['- пункт', 'список'],
    ['[текст](https://…)', 'ссылка'],
    ['![описание](/illustrations/файл.png)', 'картинка из папки frontend/public'],
    ['> цитата', 'цитата или заметка'],
  ];
  return (
    <dl className="md-cheats">
      {rows.map(([code, what]) => (
        <div key={code}>
          <dt>
            <code>{code}</code>
          </dt>
          <dd>{what}</dd>
        </div>
      ))}
    </dl>
  );
}

const TYPES = [
  ['SINGLE_CHOICE', 'Один ответ'],
  ['MULTIPLE_CHOICE', 'Несколько ответов'],
  ['TEXT_INPUT', 'Свой ответ'],
];

function formOf(ex) {
  if (!ex) return emptyExercise;
  const options = sorted(ex.exerciseOptions).map((o) => ({ text: o.option, isValid: Boolean(o.isValid) }));
  return {
    title: ex.title ?? '',
    description: ex.description ?? '',
    type: ex.type ?? 'SINGLE_CHOICE',
    hint: ex.hint ?? '',
    explanation: ex.explanation ?? '',
    answers: (ex.acceptedAnswers ?? []).join('\n'),
    options: options.length ? options : emptyExercise.options,
  };
}

function TaskStep({ exercise, title, onSave, loadTags }) {
  const initial = useMemo(() => formOf(exercise), [exercise]);
  const [form, setForm] = useState(initial);
  const [problem, setProblem] = useState('');
  const [tags, setTags] = useState({ ready: !loadTags, initial: [], value: [] });
  useEffect(() => {
    if (!loadTags) return;
    let alive = true;
    loadTags()
      .then((ids) => alive && setTags({ ready: true, initial: ids, value: ids }))
      .catch(() => alive && setTags((t) => ({ ...t, ready: true, failed: true })));
    return () => {
      alive = false;
    };
  }, [loadTags]);
  const sameTags =
    tags.value.length === tags.initial.length && tags.value.every((id) => tags.initial.includes(id));
  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || !sameTags;
  const { save, footer } = useStepSave(dirty && tags.ready, async (f) => {
    await onSave({ ...f, tagIds: tags.failed ? undefined : tags.value });
    setTags((t) => ({ ...t, initial: t.value }));
  });
  const set = (patch) => {
    setProblem('');
    setForm((f) => ({ ...f, ...patch }));
  };
  const single = form.type === 'SINGLE_CHOICE';
  const markCorrect = (i, checked) =>
    set({
      options: form.options.map((o, k) =>
        single ? { ...o, isValid: k === i } : k === i ? { ...o, isValid: checked } : o,
      ),
    });
  return (
    <div className="task-step">
      {title && <h3 className="step-title">{title}</h3>}
      <label>
        Короткий заголовок
        <input value={form.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} placeholder="Например: Найди тег абзаца" />
      </label>
      <label>
        Вопрос
        <textarea rows={3} value={form.description} maxLength={4000} onChange={(e) => set({ description: e.target.value })} placeholder="Что именно нужно сделать ученику" />
        <Count value={form.description} max={4000} />
      </label>
      <div className="type-seg" role="radiogroup" aria-label="Тип задания">
        {TYPES.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={form.type === value}
            onClick={() =>
              set({
                type: value,
                options:
                  value === 'SINGLE_CHOICE' && form.options.filter((o) => o.isValid).length > 1
                    ? form.options.map((o, k) => ({ ...o, isValid: k === form.options.findIndex((x) => x.isValid) }))
                    : form.options,
              })
            }
          >
            {label}
          </button>
        ))}
      </div>
      {isChoice(form.type) ? (
        <fieldset className="opts">
          <legend>Варианты ответа — отметь {single ? 'правильный' : 'все правильные'}</legend>
          {form.options.map((o, i) => (
            <div className={'opt' + (o.isValid ? ' correct' : '')} key={i}>
              <input
                type={single ? 'radio' : 'checkbox'}
                name="correct"
                checked={o.isValid}
                aria-label={`Вариант ${i + 1} правильный`}
                onChange={(e) => markCorrect(i, e.target.checked)}
              />
              <input
                className="opt-text"
                value={o.text}
                maxLength={500}
                placeholder={`Вариант ${i + 1}`}
                aria-label={`Текст варианта ${i + 1}`}
                onChange={(e) =>
                  set({ options: form.options.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })
                }
              />
              <IconButton
                label={`Удалить вариант ${i + 1}`}
                icon={X}
                disabled={form.options.length <= 2}
                onClick={() => set({ options: form.options.filter((_, k) => k !== i) })}
              />
            </div>
          ))}
          <button
            type="button"
            disabled={form.options.length >= LIMITS.items}
            onClick={() => set({ options: [...form.options, { text: '', isValid: false }] })}
          >
            <Plus size={15} /> Вариант
          </button>
        </fieldset>
      ) : (
        <label>
          Правильные ответы — каждый с новой строки
          <textarea rows={3} value={form.answers} spellCheck={false} onChange={(e) => set({ answers: e.target.value })} />
          <small className="hint">Регистр и пробелы по краям не важны. Например: body и &lt;body&gt;.</small>
        </label>
      )}
      <TagPicker
        value={tags.value}
        disabled={!tags.ready || tags.failed}
        note={tags.failed ? 'Не удалось загрузить теги задания — сохраним без их изменения.' : null}
        onChange={(value) => setTags((t) => ({ ...t, value }))}
      />
      <div className="task-extra">
        <label>
          Подсказка — откроется после 3-й ошибки
          <input value={form.hint} maxLength={1000} onChange={(e) => set({ hint: e.target.value })} placeholder="Необязательно" />
        </label>
        <label>
          Объяснение после решения
          <input value={form.explanation} maxLength={4000} onChange={(e) => set({ explanation: e.target.value })} placeholder="Необязательно" />
        </label>
      </div>
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      {footer(title ? 'Добавить задание' : 'Сохранить задание', () => {
        const p = validate(form);
        if (p) setProblem(p);
        else save(form);
      })}
    </div>
  );
}

function Issues({ issues }) {
  return (
    <ul className="issues">
      {issues.map((issue, i) => (
        <li key={i}>
          <AlertTriangle size={16} /> {issue}
        </li>
      ))}
    </ul>
  );
}

// По entityId из отчёта нейросети находим, что это за элемент курса и в каком он уроке
function entityIndex(course, modules) {
  const index = { [course.id]: { label: 'Курс целиком' } };
  for (const m of modules) {
    index[m.id] = { label: 'Модуль «' + m.name + '»' };
    m.lessons.forEach((l, li) => {
      const lesson = 'урок «' + l.name + '»';
      index[l.id] = { label: 'Урок «' + l.name + '»', lessonId: l.id };
      l.lessonBlocks.forEach((b, bi) => {
        const at = { lessonId: l.id, step: bi + 1 };
        index[b.id] = { ...at, label: 'Шаг ' + (bi + 1) + ', ' + lesson };
        if (b.exercise) {
          index[b.exercise.id] = { ...at, label: 'Задание «' + b.exercise.title + '», ' + lesson };
          for (const o of b.exercise.exerciseOptions ?? [])
            index[o.id] = { ...at, label: 'Вариант «' + o.option + '», ' + lesson };
        }
      });
    });
  }
  return index;
}

function AiReport({ course, modules }) {
  const report = course.aiReport;
  const index = useMemo(() => entityIndex(course, modules), [course, modules]);
  const ordered = [...report.issues].sort(
    (a, b) => (a.severity === 'critical' ? 0 : 1) - (b.severity === 'critical' ? 0 : 1),
  );
  return (
    <div className="ai-report">
      <h3>
        <Sparkles size={17} /> Отчёт нейросети
      </h3>
      <p className="ai-meta">
        <span className={'ai-score' + (report.isValid ? ' ok' : ' bad')}>{report.score} / 100</span>
        {course.aiReviewedAt && 'проверено ' + new Date(course.aiReviewedAt).toLocaleString('ru')}
      </p>
      {ordered.length ? (
        <ul className="ai-issues">
          {ordered.map((issue, i) => {
            const where = index[issue.entityId];
            return (
              <li key={i} className={issue.severity}>
                <span className="ai-badge">
                  {issue.severity === 'critical' ? 'Критично' : 'Совет'}
                </span>
                <div>
                  <strong>
                    {where?.lessonId && ['DRAFT', 'CHANGES_REQUESTED'].includes(course.status) ? (
                      <a href={link('studio', course.id, 'lesson', where.lessonId, where.step ? String(where.step) : undefined)}>
                        {where.label}
                      </a>
                    ) : (
                      where?.label ?? 'Элемент курса'
                    )}
                  </strong>
                  <p>{issue.reason}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">Замечаний нет.</p>
      )}
    </div>
  );
}

function Publish({ course, editable, issues, counts, modules, refresh, admin, owner }) {
  const summary = `В колоде ${plural(counts.modules, 'масть', 'масти', 'мастей')}, ${plural(counts.lessons, 'карта', 'карты', 'карт')} и ${plural(counts.steps, 'шаг', 'шага', 'шагов')}.`;
  return (
    <section className="studio-card">
      <header className="studio-head">
        <h2>{editable ? 'Публикация' : 'Статус курса'}</h2>
        <p>{summary}</p>
      </header>
      {course.status === 'PENDING_REVIEW' && (
        <div className="ai-pending" role="status">
          <Loader2 size={18} className="spin" />
          <div>
            <strong>Нейросеть проверяет курс</strong>
            <p>
              Обычно это занимает несколько минут, страница обновится сама. Пока идёт проверка,
              редактирование закрыто.
            </p>
          </div>
        </div>
      )}
      {course.status === 'PUBLISHED' && (
        <p className="status-note ok">
          <CheckCircle2 size={16} /> Курс опубликован и стоит на полке.
        </p>
      )}
      {course.aiReport && <AiReport course={course} modules={modules} />}
      {owner && course.status === 'PUBLISHED' && (
        <>
          <h3>Забрать на доработку</h3>
          <p>
            Курс вернётся в черновик и уйдёт с полки для новых учеников. Те, кто
            уже начал, продолжат проходить его и сразу увидят правки. После
            правок курс снова нужно отправить на проверку. Прогресс учеников
            сохранится, кроме шагов, которые ты удалишь или перепишешь.
          </p>
          <Form
            label={
              <>
                <Undo2 size={15} /> Забрать на доработку
              </>
            }
            onSave={async () => {
              await Api.reviseCourse(course.id);
              refresh();
            }}
          />
        </>
      )}
      {admin && course.status === 'PUBLISHED' && (
        <>
          <h3>Снять с публикации</h3>
          <p>
            Для нарушений: курс скроется у всех, включая учеников, которые его
            уже проходят. Автор сможет поправить курс и отправить на проверку.
          </p>
          <Form
            label="Снять с публикации"
            onSave={async () => {
              await mutate('/course/' + course.id + '/unpublish', 'POST');
              refresh();
            }}
          />
        </>
      )}
      {admin && !editable && (
        <details className="danger-zone">
          <summary>Удалить курс</summary>
          <p>Курс удалится вместе с модулями, уроками, заданиями и прогрессом учеников.</p>
          <DeleteButton
            what={`курс «${course.name}» и все его материалы`}
            onDelete={async () => {
              await Api.deleteCourse(course.id);
              go('studio', 'all');
            }}
          >
            Удалить курс навсегда
          </DeleteButton>
        </details>
      )}
      {editable &&
        (issues.length ? (
          <>
            <h3>Что поправить перед отправкой</h3>
            <Issues issues={issues} />
          </>
        ) : (
          <>
            <p className="status-note ok">
              <CheckCircle2 size={16} /> Всё заполнено — можно отправлять на проверку.
            </p>
            <p>
              Курс проверит нейросеть: содержание уроков, правильность ответов в заданиях и
              логику программы. Если критических замечаний не будет, курс сразу появится на
              полке. Советы публикацию не блокируют.
            </p>
            <Form
              label={
                <>
                  <Sparkles size={15} /> Отправить на проверку
                </>
              }
              onSave={async () => {
                await mutate('/course/' + course.id + '/submit-for-review', 'POST');
                refresh();
              }}
            />
          </>
        ))}
    </section>
  );
}

function Preview({ course, modules }) {
  return (
    <section className="studio-card">
      <header className="studio-head">
        <h2>{course.name}</h2>
        <p>{course.description}</p>
      </header>
      {modules.map((m) => (
        <section className="prog-module" key={m.id}>
          <header>
            <Suit tech={m.tech} size="sm" /> <strong>{m.name}</strong>
          </header>
          {m.lessons.map((l, li) => (
            <details key={l.id} className="preview-lesson">
              <summary>
                <span className="prog-rank">{rankOf(li + 1)}</span> {l.name}
              </summary>
              {l.description && <p>{l.description}</p>}
              {l.lessonBlocks.map((b, bi) => (
                <div className="preview-step" key={b.id}>
                  <small className="muted">
                    Шаг {bi + 1} · {b.type === 'TEXT' ? 'теория' : 'задание'}
                  </small>
                  {b.exercise ? (
                    <>
                      <strong>{b.exercise.title}</strong>
                      <p>{b.exercise.description}</p>
                      <ul className="preview-opts">
                        {sorted(b.exercise.exerciseOptions).map((o) => (
                          <li key={o.id} className={o.isValid ? 'correct' : ''}>
                            {o.isValid && <CheckCircle2 size={14} />} {o.option}
                          </li>
                        ))}
                      </ul>
                      {b.exercise.acceptedAnswers?.length > 0 && (
                        <small>Принимаем ответы: {b.exercise.acceptedAnswers.join(', ')}</small>
                      )}
                    </>
                  ) : (
                    <div className="prose">
                      <Markdown>{b.content}</Markdown>
                    </div>
                  )}
                </div>
              ))}
            </details>
          ))}
        </section>
      ))}
    </section>
  );
}
