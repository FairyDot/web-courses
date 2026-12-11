import React, { useEffect, useState } from 'react';
import { Api } from '../api/endpoints.js';
import { DeleteButton, ErrorNote, Loading } from './ui.jsx';

const TYPES = [
  ['SINGLE_CHOICE', 'Один вариант'],
  ['MULTIPLE_CHOICE', 'Несколько вариантов'],
  ['TEXT_INPUT', 'Короткий ответ'],
];
export const isChoice = (type) => type === 'SINGLE_CHOICE' || type === 'MULTIPLE_CHOICE';
export const emptyExercise = { title: '', description: '', type: 'SINGLE_CHOICE', hint: '', explanation: '', answers: '', options: [{ text: '', isValid: true }, { text: '', isValid: false }] };

export const LIMITS = { title: 200, description: 4000, hint: 1000, explanation: 4000, option: 500, answer: 500, items: 10 };

// Те же правила, что answerTextIssue на бэке (exercise-rules.ts):
// код вроде <p> можно, картинки, src= и ссылки — нельзя.
const NOT_TEXT = [
  /<\s*\/?\s*(img|src|picture|svg|video|iframe|a)\b/i,
  /\bsrc\s*=/i,
  /!\[[^\]]*\]\(/,
  /\bhttps?:\/\//i,
  /\bwww\.\S/i,
  /\bdata:image\//i,
];
const notText = (text) => NOT_TEXT.some((pattern) => pattern.test(text));
const NOT_TEXT_ERROR = 'Ответы могут быть только текстом: картинки и ссылки не поддерживаются.';

const answerList = (text) =>[...new Set(text.split('\n').map((a) => a.trim()).filter(Boolean))];

export function validate(form) {
  if (!form.title.trim()) return 'Заполни заголовок задания.';
  if (!form.description.trim()) return 'Заполни вопрос задания.';
  if (form.title.trim().length > LIMITS.title) return `Заголовок — максимум ${LIMITS.title} символов.`;
  if (form.description.trim().length > LIMITS.description) return `Вопрос — максимум ${LIMITS.description} символов.`;
  if (form.hint.trim().length > LIMITS.hint) return `Подсказка — максимум ${LIMITS.hint} символов.`;
  if (form.explanation.trim().length > LIMITS.explanation) return `Объяснение — максимум ${LIMITS.explanation} символов.`;
  if (form.type === 'TEXT_INPUT') {
    const answers = answerList(form.answers);
    if (!answers.length) return 'Укажи хотя бы один правильный ответ.';
    if (answers.length > LIMITS.items) return `Правильных ответов — не больше ${LIMITS.items}.`;
    if (answers.some((a) => a.length > LIMITS.answer)) return `Каждый ответ — максимум ${LIMITS.answer} символов.`;
    if (answers.some(notText)) return NOT_TEXT_ERROR;
    return '';
  }
  const options = form.options.filter((o) => o.text.trim());
  if (options.length < 2) return 'Нужно минимум два заполненных варианта ответа.';
  if (options.length > LIMITS.items) return `Вариантов — не больше ${LIMITS.items}.`;
  const texts = options.map((o) => o.text.trim().toLowerCase());
  if (new Set(texts).size !== texts.length) return 'Варианты ответа не должны повторяться.';
  if (options.some((o) => notText(o.text))) return NOT_TEXT_ERROR;
  if (form.options.some((o) => o.isValid && !o.text.trim())) return 'Правильным отмечен пустой вариант — заполни его или сними отметку.';
  const correct = options.filter((o) => o.isValid).length;
  if (form.type === 'SINGLE_CHOICE' && correct !== 1) return 'Отметь ровно один правильный вариант.';
  if (form.type === 'MULTIPLE_CHOICE' && correct < 1) return 'Отметь хотя бы один правильный вариант.';
  return '';
}

export function payloadOf(form, creating) {
  const opt = (v) => (creating && !v.trim() ? undefined : v.trim());
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    type: form.type,
    acceptedAnswers: form.type === 'TEXT_INPUT' ? answerList(form.answers) : [],
    hint: opt(form.hint),
    explanation: opt(form.explanation),
  };
}
export const optionsOf = (form) => form.options.filter((o) => o.text.trim())
  .map((o, i) => ({ option: o.text.trim(), position: i + 1, isValid: o.isValid }));

function ExerciseForm({ initial, position, onSubmit, onCancel, submitLabel }) {
  const [form, setForm] = useState(initial);
  const [pos, setPos] = useState(position);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setOption = (i, patch) => set({ options: form.options.map((o, k) => (k === i ? { ...o, ...patch } : o)) });

  async function submit(event) {
    event.preventDefault();
    const problem = validate(form);
    if (problem) { setError(problem); return; }
    setBusy(true);
    setError('');
    try { await onSubmit(form, Number(pos)); }
    catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <form className="entity-form exercise-form" onSubmit={submit}>
      <div className="entity-fields">
        <label>Заголовок<input maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} required disabled={busy} /></label>
        <label className="narrow">Позиция<input type="number" max={2147483647} min="1" step="1" value={pos} onChange={(e) => setPos(e.target.value)} required disabled={busy} /></label>
        <label className="wide">Вопрос<textarea rows={2} maxLength={4000} value={form.description} onChange={(e) => set({ description: e.target.value })} required disabled={busy} /></label>
      </div>

      <fieldset className="type-switch" disabled={busy}>
        <legend>Тип задания</legend>
        {TYPES.map(([value, label]) => (
          <label key={value} className="option">
            <input type="radio" name="exercise-type" checked={form.type === value} onChange={() => set({ type: value })} />{label}
          </label>
        ))}
      </fieldset>

      {isChoice(form.type) ? (
        <fieldset className="options-editor" disabled={busy}>
          <legend>Варианты ответа — отметь правильные</legend>
          {form.options.map((o, i) => (
            <div className="option-row" key={i}>
              <input type={form.type === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'} name="correct" checked={o.isValid}
                aria-label={`Вариант ${i + 1} правильный`}
                onChange={(e) => set({ options: form.options.map((x, k) => (form.type === 'SINGLE_CHOICE' ? { ...x, isValid: k === i } : k === i ? { ...x, isValid: e.target.checked } : x)) })} />
              <input maxLength={500} value={o.text} onChange={(e) => setOption(i, { text: e.target.value })} aria-label={`Текст варианта ${i + 1}`} placeholder={`Вариант ${i + 1}`} />
              <button type="button" className="btn btn-ghost" onClick={() => set({ options: form.options.filter((_, k) => k !== i) })}
                disabled={form.options.length <= 2} aria-label={`Удалить вариант ${i + 1}`}>×</button>
            </div>
          ))}
          <button type="button" disabled={form.options.length >= LIMITS.items} className="btn btn-ghost" onClick={() => set({ options: [...form.options, { text: '', isValid: false }] })}>Добавить вариант</button>
        </fieldset>
      ) : (
        <label className="block-field">Допустимые ответы — каждый с новой строки
          <textarea rows={3} value={form.answers} onChange={(e) => set({ answers: e.target.value })} disabled={busy} spellCheck="false" />
          <small>Например: body и &lt;body&gt;</small>
        </label>
      )}

      <div className="entity-fields">
        <label>Подсказка<input maxLength={1000} value={form.hint} onChange={(e) => set({ hint: e.target.value })} disabled={busy} /></label>
        <label>Объяснение после решения<input maxLength={4000} value={form.explanation} onChange={(e) => set({ explanation: e.target.value })} disabled={busy} /></label>
      </div>

      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="entity-actions">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Сохраняем…' : submitLabel}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>Отмена</button>
      </div>
    </form>
  );
}

function TextForm({ content = '', position, onSubmit, onCancel, submitLabel }) {
  const [text, setText] = useState(content);
  const [pos, setPos] = useState(position);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (!text.trim()) { setError('Текстовый блок не может быть пустым.'); return; }
    setBusy(true);
    setError('');
    try { await onSubmit(text, Number(pos)); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return (
    <form className="entity-form" onSubmit={submit}>
      <div className="entity-fields">
        <label className="wide">Текст в Markdown
          <textarea rows={10} maxLength={40000} value={text} onChange={(e) => setText(e.target.value)} disabled={busy} spellCheck="true" />
          <small>Заголовки — ##, код — в обратных кавычках, картинка — ![описание](/путь.png)</small>
        </label>
        <label className="narrow">Позиция<input type="number" max={2147483647} min="1" step="1" value={pos} onChange={(e) => setPos(e.target.value)} required disabled={busy} /></label>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="entity-actions">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Сохраняем…' : submitLabel}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>Отмена</button>
      </div>
    </form>
  );
}

export function BlockTools({ ids, block, editing, onEdit, onChanged }) {
  const { courseId: c, moduleId: m, lessonId: l } = ids;
  if (!block.id) return null;

  if (editing) {
    return block.type === 'EXERCISE' && block.exercise?.id
      ? <ExerciseEdit ids={ids} block={block} onDone={onChanged} onCancel={() => onEdit(null)} />
      : <TextForm content={block.content} position={block.position} submitLabel="Сохранить блок" onCancel={() => onEdit(null)}
          onSubmit={async (content, position) => { await Api.updateBlock(c, m, l, block.id, { content, position }); await onChanged(); }} />;
  }
  return (
    <div className="block-admin">
      <button type="button" className="btn btn-ghost" onClick={() => onEdit(block.id)}>Изменить блок</button>
      <DeleteButton what={block.type === 'EXERCISE' ? 'задание вместе с попытками учеников' : 'текстовый блок'}
        onDelete={async () => { await Api.deleteBlock(c, m, l, block.id); await onChanged(); }}>Удалить</DeleteButton>
    </div>
  );
}

function ExerciseEdit({ ids, block, onDone, onCancel }) {
  const { courseId: c, moduleId: m, lessonId: l } = ids;
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState('');
  const exId = block.exercise.id;

  useEffect(() => {
    Api.exerciseForEditor(c, m, l, block.id, exId).then((ex) => setInitial({
      title: ex.title ?? '', description: ex.description ?? '', type: ex.type, hint: ex.hint ?? '', explanation: ex.explanation ?? '',
      answers: (ex.acceptedAnswers ?? []).join('\n'),
      options: ex.exerciseOptions?.length
        ? ex.exerciseOptions.map((o) => ({ text: o.option, isValid: o.isValid }))
        : emptyExercise.options,
    })).catch((e) => setError(e.message));
  }, [c, m, l, block.id, exId]);

  if (error) return <ErrorNote message={error} />;
  if (!initial) return <Loading>Загружаем задание…</Loading>;
  return (
    <ExerciseForm initial={initial} position={block.position} submitLabel="Сохранить задание" onCancel={onCancel}
      onSubmit={async (form, position) => {
        await Api.updateExercise(c, m, l, block.id, exId, payloadOf(form, false));
        if (isChoice(form.type)) await Api.saveOptions(c, m, l, block.id, exId, optionsOf(form));
        if (position !== block.position) await Api.updateBlock(c, m, l, block.id, { position });
        await onDone();
      }} />
  );
}

export function AddBlock({ ids, nextPosition, onChanged }) {
  const { courseId: c, moduleId: m, lessonId: l } = ids;
  const [mode, setMode] = useState(null);
  const done = async () => { setMode(null); await onChanged(); };

  return (
    <div className="add-block">
      {!mode && (
        <div className="block-admin">
          <span className="author-label">Новый блок</span>
          <button type="button" className="btn btn-ghost" onClick={() => setMode('TEXT')}>Теория</button>
          <button type="button" className="btn btn-ghost" onClick={() => setMode('EXERCISE')}>Задание</button>
        </div>
      )}
      {mode === 'TEXT' && (
        <TextForm position={nextPosition} submitLabel="Добавить теорию" onCancel={() => setMode(null)}
          onSubmit={async (content, position) => { await Api.createBlock(c, m, l, { type: 'TEXT', position, content }); await done(); }} />
      )}
      {mode === 'EXERCISE' && (
        <ExerciseForm initial={emptyExercise} position={nextPosition} submitLabel="Добавить задание" onCancel={() => setMode(null)}
          onSubmit={async (form, position) => {
            const block = await Api.createBlock(c, m, l, { type: 'EXERCISE', position });
            try {
              const ex = await Api.createExercise(c, m, l, block.id, payloadOf(form, true));
              if (isChoice(form.type)) await Api.saveOptions(c, m, l, block.id, ex.id, optionsOf(form));
            } catch (e) {
              await Api.deleteBlock(c, m, l, block.id).catch(() => {});
              throw e;
            }
            await done();
          }} />
      )}
    </div>
  );
}
