import React, { useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { Api } from '../api/endpoints.js';
import { DeleteButton } from '../components/ui.jsx';
import { State, useData } from './common.jsx';
import {
  AchIcon,
  ICONS,
  ICON_NAMES,
  KIND_LABELS,
  Medal,
  THRESHOLD_LABELS,
} from './achievements.jsx';

const CUSTOM_KINDS = ['LESSONS_DONE', 'NO_MISTAKES_LESSON', 'PERFECT_COURSE'];
const DEFAULT_THRESHOLD = { LESSONS_DONE: 3, PERFECT_COURSE: 3 };

function IconPicker({ value, onChange }) {
  return (
    <div className="icon-pick" role="radiogroup" aria-label="Иконка">
      {Object.keys(ICONS).map((key) => (
        <button
          type="button"
          key={key}
          aria-pressed={value === key}
          aria-label={ICON_NAMES[key]}
          title={ICON_NAMES[key]}
          onClick={() => onChange(key)}
        >
          <AchIcon icon={key} size={17} />
        </button>
      ))}
    </div>
  );
}

function AchievementForm({ initial, withKind, onSave, onCancel, label }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const usesThreshold = form.kind in THRESHOLD_LABELS;
  return (
    <form
      className="ach-form form"
      onSubmit={async (e) => {
        e.preventDefault();
        const title = form.title.trim();
        const description = form.description.trim();
        if (title.length < 2 || title.length > 60) return setError('Название — от 2 до 60 символов.');
        if (description.length < 2 || description.length > 200)
          return setError('Описание — от 2 до 200 символов.');
        const body = { title, description, icon: form.icon };
        if (withKind) body.kind = form.kind;
        if (usesThreshold) {
          const n = Number(form.threshold);
          if (!Number.isInteger(n) || n < (form.kind === 'LESSONS_DONE' ? 1 : 0) || n > 1000)
            return setError(form.kind === 'LESSONS_DONE' ? 'Число уроков — от 1 до 1000.' : 'Число ошибок — от 0 до 1000.');
          body.threshold = n;
        }
        setBusy(true);
        setError('');
        try {
          await onSave(body);
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>
        {withKind && (
          <label>
            Условие
            <select
              value={form.kind}
              onChange={(e) => set({ kind: e.target.value, threshold: DEFAULT_THRESHOLD[e.target.value] ?? '' })}
            >
              {CUSTOM_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="row2">
          <label>
            Название
            <input value={form.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} required />
          </label>
          {usesThreshold && (
            <label>
              {THRESHOLD_LABELS[form.kind]}
              <input
                type="number"
                min={form.kind === 'LESSONS_DONE' ? 1 : 0}
                max={1000}
                value={form.threshold}
                onChange={(e) => set({ threshold: e.target.value })}
                required
              />
            </label>
          )}
        </div>
        <label>
          Описание
          <input value={form.description} maxLength={200} onChange={(e) => set({ description: e.target.value })} required />
        </label>
        <div>
          <span className="icon-label">Иконка</span>
          <IconPicker value={form.icon} onChange={(icon) => set({ icon })} />
        </div>
      </fieldset>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {busy ? 'Сохранение…' : label}
        </button>
        <button type="button" onClick={onCancel} disabled={busy}>
          Отмена
        </button>
      </div>
    </form>
  );
}

function describe(a) {
  return [
    KIND_LABELS[a.kind],
    a.threshold != null && a.kind in THRESHOLD_LABELS && `порог: ${a.threshold}`,
    a.earnedCount > 0 && `получили: ${a.earnedCount}`,
    a.archived && 'скрыта',
  ]
    .filter(Boolean)
    .join(' · ');
}

function AchievementList({ items, courseId, editable, reload }) {
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const toggle = async (a) => {
    setError('');
    try {
      await Api.updateAchievement(courseId, a.id, { archived: !a.archived });
      reload();
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ul className="ach-editor">
        {items.map((a) =>
          editing === a.id ? (
            <li key={a.id}>
              <AchievementForm
                label="Сохранить"
                initial={{ kind: a.kind, title: a.title, description: a.description, icon: a.icon, threshold: a.threshold ?? '' }}
                onCancel={() => setEditing(null)}
                onSave={async (body) => {
                  await Api.updateAchievement(courseId, a.id, body);
                  setEditing(null);
                  reload();
                }}
              />
            </li>
          ) : (
            <li key={a.id} className={a.archived ? 'hidden' : ''}>
              <Medal achievement={a} locked={a.archived} />
              <div className="ach-body">
                <strong>{a.title}</strong>
                <span>{a.description}</span>
                <small>{describe(a)}</small>
              </div>
              {editable && (
                <div className="ach-actions">
                  {!a.archived && (
                    <button type="button" className="icon-btn" aria-label="Изменить ачивку" title="Изменить" onClick={() => setEditing(a.id)}>
                      <Pencil size={16} />
                    </button>
                  )}
                  {a.generated ? (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={a.archived ? 'Вернуть ачивку' : 'Скрыть ачивку'}
                      title={a.archived ? 'Вернуть' : 'Скрыть'}
                      onClick={() => toggle(a)}
                    >
                      {a.archived ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                  ) : (
                    <DeleteButton
                      label={`Удалить ачивку «${a.title}»`}
                      what={`ачивку «${a.title}»`}
                      onDelete={async () => {
                        await Api.deleteAchievement(courseId, a.id);
                        reload();
                      }}
                    >
                      <Trash2 size={15} />
                    </DeleteButton>
                  )}
                </div>
              )}
            </li>
          ),
        )}
      </ul>
    </>
  );
}

export function StudioAchievements({ courseId, editable }) {
  const list = useData('/course/' + courseId + '/achievements');
  const [adding, setAdding] = useState(false);
  return (
    <section className="studio-card">
      <header className="studio-head">
        <h2>Ачивки курса</h2>
        <p>
          Основные ачивки создаются сами по программе: за первый урок, за каждый модуль и за весь
          курс. Их можно переименовать или скрыть, а также добавить свои.
        </p>
      </header>
      <State resource={list}>
        {(items) => (
          <>
            <AchievementList items={items} courseId={courseId} editable={editable} reload={list.reload} />
            {editable &&
              (adding ? (
                <AchievementForm
                  withKind
                  label="Добавить ачивку"
                  initial={{ kind: 'LESSONS_DONE', title: '', description: '', icon: 'star', threshold: 3 }}
                  onCancel={() => setAdding(false)}
                  onSave={async (body) => {
                    await Api.createAchievement(courseId, body);
                    setAdding(false);
                    list.reload();
                  }}
                />
              ) : (
                <button type="button" onClick={() => setAdding(true)}>
                  <Plus size={16} /> Своя ачивка
                </button>
              ))}
            {!editable && <p className="muted">Менять ачивки можно, пока курс в черновике или на доработке.</p>}
          </>
        )}
      </State>
    </section>
  );
}
