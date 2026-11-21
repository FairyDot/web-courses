import React, { useLayoutEffect, useRef } from 'react';
import Markdown from 'react-markdown';
import { BookOpen, Check, CheckCheck, ChevronLeft, ChevronRight, CodeXml, Copy, FlaskConical, ListChecks, PencilLine, CircleDot, CircleCheck, CircleAlert } from 'lucide-react';
import { isCorrect } from './course.js';
import { scrollPosition } from './storage.js';

export function ScrollPane({ id, children, extra = '', label }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    ref.current.scrollTop = scrollPosition(id);
  }, [id]);
  return <section ref={ref} className={'scroll-pane ' + extra} aria-label={label}
    onScroll={(event) => scrollPosition(id, event.currentTarget.scrollTop)}>{children}</section>;
}

function CodeExample({ example }) {
  const [copied, setCopied] = React.useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(example);
      setCopied('Скопировано');
    } catch { setCopied('Выдели и скопируй код'); }
  }
  return <div className="codebox">
    <div className="codebar"><span><CodeXml size={16}/> HTML</span>
      <button onClick={copy} title="Скопировать пример" aria-label="Скопировать пример">{copied || <Copy size={15}/>}</button></div>
    <pre><code>{example.split('\n').map((line, i) =>
      <span className="code-line" key={i}><span className="line-no" aria-hidden="true">{i + 1}</span><span>{line.split(/(<[^>]*>)/g).map((part, j) =>
        part.startsWith('<') ? <b key={j}>{part}</b> : part)}</span></span>)}</code></pre>
  </div>;
}

function Theory({ lesson, record, update }) {
  return <article className="paper">
    <div className="panel-label"><BookOpen size={17}/> Теория</div>
    <h2>{lesson.description}</h2>
    <div className="markdown"><Markdown>{lesson.theory}</Markdown></div>
    <h3>Пример кода</h3>
    <CodeExample example={lesson.example}/>
    <button className={'read-button ' + (record.read ? 'done' : '')} disabled={record.read}
      onClick={() => update({ read: true })}>{record.read ? <CheckCheck/> : <Check/>}{record.read ? 'Теория прочитана' : 'Отметить прочитанным'}</button>
  </article>;
}

const types = {
  SINGLE_CHOICE: [CircleDot, 'Один вариант'],
  MULTIPLE_CHOICE: [ListChecks, 'Несколько вариантов'],
  TEXT_INPUT: [PencilLine, 'Ввод текста'],
};

function Practice({ lesson, record, update }) {
  const index = record.task ?? 0;
  const exercise = lesson.exercises[index];
  const [Icon, typeName] = types[exercise.type];
  const answers = record.answers ?? {};
  const results = record.results ?? {};
  const value = answers[index];
  const feedback = results[index];
  const canSubmit = Array.isArray(value) ? value.length > 0 : typeof value === 'string' ? Boolean(value.trim()) : value !== undefined;
  function edit(next) {
    update({ answers: { ...answers, [index]: next }, results: { ...results, [index]: null } });
  }
  function submit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    const passed = isCorrect(exercise, value);
    update({
      results: { ...results, [index]: passed ? 'passed' : 'failed' },
      passed: { ...record.passed, [index]: passed || Boolean(record.passed?.[index]) },
    });
  }
  return <article className="paper practice">
    <div className="practice-head"><div className="panel-label"><FlaskConical size={17}/> Практика</div>
      <div className="stepper">
        <button aria-label="Предыдущее задание" disabled={!index} onClick={() => update({ task: index - 1 })}><ChevronLeft/></button>
        <span>{index + 1} / {lesson.exercises.length}</span>
        <button aria-label="Следующее задание" disabled={index + 1 === lesson.exercises.length} onClick={() => update({ task: index + 1 })}><ChevronRight/></button>
      </div></div>
    <div className="task-type"><Icon size={14}/>{typeName}{record.passed?.[index] && <CircleCheck size={15} aria-label="Выполнено"/>}</div>
    <h2>{exercise.question}</h2>
    <form onSubmit={submit}>
      {exercise.type === 'TEXT_INPUT' ? <label className="text-label">Твой ответ<input type="text" autoComplete="off" placeholder="Введи ответ" value={value ?? ''} onChange={e => edit(e.target.value)}/></label> :
        <fieldset aria-label={exercise.question}>{exercise.options.map((option, i) => {
          const multi = exercise.type === 'MULTIPLE_CHOICE';
          const selected = multi ? (value ?? []).includes(i) : value === i;
          return <label key={i} className={'option ' + (selected ? 'selected' : '')}>
            <input type={multi ? 'checkbox' : 'radio'} name={lesson.id + index} checked={selected}
              onChange={() => edit(multi ? selected ? value.filter(v => v !== i) : [...(value ?? []), i] : i)} />
            <span>{option}</span>
          </label>;
        })}</fieldset>}
      <button className="primary" disabled={!canSubmit}>Проверить ответ</button>
      <div aria-live="polite">{feedback && <p className={'feedback ' + feedback}>{feedback === 'passed' ? <CircleCheck/> : <CircleAlert/>}{feedback === 'passed' ? 'Верно! Задание выполнено.' : 'Пока неверно. Попробуй ещё раз.'}</p>}</div>
    </form>
  </article>;
}

export function Lesson({ lesson, record, update, split }) {
  const theory = <Theory lesson={lesson} record={record} update={update}/>;
  const practice = <Practice lesson={lesson} record={record} update={update}/>;
  if (!split) return <ScrollPane id={lesson.id + '/joined'} extra="joined" label="Материалы урока">{theory}{practice}</ScrollPane>;
  return <div className="columns">
    <ScrollPane id={lesson.id + '/theory'} label="Теория урока">{theory}</ScrollPane>
    <ScrollPane id={lesson.id + '/practice'} label="Задания урока">{practice}</ScrollPane>
  </div>;
}
