import React, { useState } from 'react';
import { ArrowRight, Brain, CalendarDays, Check, PenLine, Pencil, X } from 'lucide-react';
import { Api } from '../api/endpoints.js';
import { useSession } from '../lib/session.jsx';
import { Empty, PageHead, State, link, useData } from './common.jsx';
import { Medal } from './achievements.jsx';

const rules = new Intl.PluralRules('ru');
const counted = (n, one, few, many) =>
  `${n} ${{ one, few, many, other: many }[rules.select(n)]}`;
const date = (d) =>
  new Date(d).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' });
const ROLES = { USER: 'Ученик', AUTHOR: 'Автор', ADMIN: 'Администратор' };

export function Profile() {
  const profile = useData('/user/me/profile');
  return <State resource={profile}>{(data) => <ProfileView data={data} reload={profile.reload} />}</State>;
}

function NameEditor({ name, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!editing)
    return (
      <button className="text-btn name-edit" onClick={() => { setValue(name); setEditing(true); }}>
        <Pencil size={14} /> Изменить имя
      </button>
    );
  return (
    <form
      className="name-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const next = value.trim();
        if (next.length < 2 || next.length > 24) return setError('Имя — от 2 до 24 символов.');
        setBusy(true);
        try {
          await Api.updateMe({ name: next });
          setEditing(false);
          setError('');
          await onSaved();
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        minLength={2}
        maxLength={24}
        aria-label="Новое имя"
        autoFocus
        disabled={busy}
      />
      <button className="primary small" disabled={busy} aria-label="Сохранить имя">
        <Check size={15} />
      </button>
      <button type="button" className="small" onClick={() => setEditing(false)} aria-label="Отмена">
        <X size={15} />
      </button>
      {error && <small className="error" role="alert">{error}</small>}
    </form>
  );
}

const AUTHOR_PERKS = [
  'Редактор уроков, теории и заданий',
  'Проверка курса нейросетью за несколько минут',
  'Статистика по ученикам и сложным заданиям',
];

function BecomeAuthor({ onBecame }) {
  const session = useSession();
  const [state, setState] = useState({ busy: false, error: '', done: false });
  if (state.done)
    return (
      <section className="author-cta done">
        <span className="author-cta-icon">
          <Check size={22} />
        </span>
        <div className="author-cta-text">
          <strong>Студия открыта</strong>
          <p>Собери свою колоду: после проверки нейросетью она появится на полке.</p>
        </div>
        <a className="primary author-cta-btn" href={link('studio', 'new')}>
          Создать курс <ArrowRight size={15} />
        </a>
      </section>
    );
  return (
    <section className="author-cta">
      <span className="author-cta-icon">
        <PenLine size={22} />
      </span>
      <div className="author-cta-text">
        <strong>Хочешь делать свои колоды?</strong>
        <p>Стань автором — откроется студия, где можно собирать курсы для других учеников.</p>
        <ul className="author-cta-perks">
          {AUTHOR_PERKS.map((perk) => (
            <li key={perk}>
              <Check size={14} /> {perk}
            </li>
          ))}
        </ul>
        {state.error && <small className="error" role="alert">{state.error}</small>}
      </div>
      <button
        className="primary author-cta-btn"
        disabled={state.busy}
        onClick={async () => {
          setState({ busy: true, error: '', done: false });
          try {
            await Api.becomeAuthor();
            onBecame();
            await session.reloadUser();
            setState({ busy: false, error: '', done: true });
          } catch (e) {
            setState({ busy: false, error: e.message, done: false });
          }
        }}
      >
        {state.busy ? 'Открываем…' : (
          <>
            Стать автором <ArrowRight size={15} />
          </>
        )}
      </button>
    </section>
  );
}

function shift(day, delta) {
  return new Date(Date.parse(day + 'T00:00:00Z') + delta * 86400000).toISOString().slice(0, 10);
}

function Calendar({ streak }) {
  const active = new Set(streak.days);
  const end = streak.today;
  const weekday = (new Date(end + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const start = shift(end, -(15 * 7 + weekday));
  const cells = [];
  for (let d = start; d <= end; d = shift(d, 1)) cells.push(d);
  return (
    <div className="calendar" role="img" aria-label={`Дней с занятиями за последние 16 недель: ${cells.filter((d) => active.has(d)).length}`}>
      {cells.map((d) => (
        <span key={d} className={active.has(d) ? 'on' : ''} title={new Date(d + 'T12:00:00Z').toLocaleDateString('ru') + (active.has(d) ? ' — занимался' : '')} />
      ))}
    </div>
  );
}

function ProfileView({ data, reload }) {
  const session = useSession();
  // После «Стать автором» роль меняется, но блок остаётся, чтобы показать «Студия открыта»
  const [becameAuthor, setBecameAuthor] = useState(false);
  const { user, stats, streak, courses, weakTags, achievements } = data;
  const earned = achievements.filter((a) => a.earnedAt);
  const locked = achievements.filter((a) => !a.earnedAt);
  return (
    <div className="profile-page">
      <PageHead section="Личный кабинет" title={user.name} />
      <div className="profile-meta">
        <span className="avatar big">{user.name[0]}</span>
        <div>
          <span className="role-pill">{ROLES[user.role] ?? user.role}</span>
          <small>{user.email} · с нами с {date(user.createdAt)}</small>
          <NameEditor
            name={user.name}
            onSaved={async () => {
              await session.reloadUser();
              reload();
            }}
          />
        </div>
      </div>

      {((user.role === 'USER' && session.user?.role === 'USER') || becameAuthor) && (
        <BecomeAuthor
          onBecame={() => {
            setBecameAuthor(true);
            reload();
          }}
        />
      )}

      <div className="stat-tiles">
        <div className="tile accent">
          <small>Серия</small>
          <strong>{counted(streak.current, 'день', 'дня', 'дней')}</strong>
          <span>лучшая — {counted(streak.best, 'день', 'дня', 'дней')}</span>
        </div>
        <div className="tile">
          <small>Уроков пройдено</small>
          <strong>{stats.lessonsDone}</strong>
          <span>{counted(stats.blocksDone, 'шаг', 'шага', 'шагов')}</span>
        </div>
        <div className="tile">
          <small>Колод собрано</small>
          <strong>{stats.coursesDone}</strong>
          <span>начато {stats.coursesStarted}</span>
        </div>
        <div className="tile">
          <small>Ачивки</small>
          <strong>
            {earned.length}
            <em> / {achievements.length}</em>
          </strong>
          <span>
            верных ответов {stats.correctAnswers} · ошибок {stats.mistakes}
          </span>
        </div>
      </div>

      <section className="profile-block">
        <h2>
          <CalendarDays size={18} /> Активность
        </h2>
        <Calendar streak={streak} />
      </section>

      <div className="profile-cols">
        <section className="profile-block">
          <h2>Мои колоды</h2>
          {courses.length ? (
            <ul className="my-courses">
              {courses.map((c) => (
                <li key={c.id}>
                  {c.available ? <a href={link('learn', c.id)}>{c.name}</a> : <span>{c.name}</span>}
                  <span className="bar" style={{ '--p': c.percent / 100 }} />
                  <small>
                    {c.completedAt
                      ? 'собрана ' + new Date(c.completedAt).toLocaleDateString('ru')
                      : `${c.lessonsDone} из ${c.lessonsTotal} уроков · ${c.percent}%`}
                    {c.inRevision && ' · на доработке у автора'}
                    {!c.available && ' · снята с полки'}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>
              Ты ещё не начал ни одной колоды. <a href={link('catalog')}>К полке курсов</a>
            </Empty>
          )}
        </section>

        <section className="profile-block">
          <h2>
            <Brain size={18} /> Слабые темы
          </h2>
          {weakTags.length ? (
            <>
              <ul className="weak-tags">
                {weakTags.map((t) => (
                  <li key={t.id}>
                    <span>{t.name}</span>
                    <small>{counted(t.mistakes, 'ошибка', 'ошибки', 'ошибок')}</small>
                  </li>
                ))}
              </ul>
              <a className="outline" href={link('review')}>
                К повторению <ArrowRight size={15} />
              </a>
            </>
          ) : (
            <p className="muted">Ошибок пока нет — повторять нечего.</p>
          )}
        </section>
      </div>

      <section className="profile-block">
        <h2>Ачивки</h2>
        {achievements.length ? (
          <ul className="ach-grid">
            {[...earned, ...locked].map((a) => (
              <li key={a.id} className={a.earnedAt ? 'earned' : 'locked'}>
                <Medal achievement={a} locked={!a.earnedAt} />
                <div>
                  <strong>{a.title}</strong>
                  <span>{a.description}</span>
                  <small>
                    {a.course ? a.course.name : 'Вся платформа'}
                    {a.earnedAt && ' · ' + new Date(a.earnedAt).toLocaleDateString('ru')}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Ачивки появятся, когда начнёшь проходить колоды.</Empty>
        )}
      </section>
    </div>
  );
}
