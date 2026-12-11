import React, { useState } from 'react';
import { ArrowRight, Brain, Check, Eye, RotateCcw, X } from 'lucide-react';
import { Api } from '../api/endpoints.js';
import { useSession } from '../lib/session.jsx';
import { PageHead, State, link, useData } from './common.jsx';
import { Md } from './markdown.jsx';
import { OptionText, plain } from './Deck.jsx';

const rules = new Intl.PluralRules('ru');
const counted = (n, one, few, many) =>
  `${n} ${{ one, few, many, other: many }[rules.select(n)]}`;

function when(dueAt) {
  if (!dueAt) return null;
  const minutes = Math.round((new Date(dueAt) - Date.now()) / 60000);
  if (minutes < 60) return `через ${counted(Math.max(1, minutes), 'минуту', 'минуты', 'минут')}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `через ${counted(hours, 'час', 'часа', 'часов')}`;
  return new Date(dueAt).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export function Review() {
  const [round, setRound] = useState(0);
  const due = useData('/review/due?limit=10&round=' + round);
  return (
    <>
      <PageHead title="Повторение" />
      <State resource={due}>
        {(data) => <ReviewRound key={round} items={data.items} onAgain={() => setRound((n) => n + 1)} />}
      </State>
    </>
  );
}

function Nothing() {
  const stats = useData('/review/stats');
  return (
    <div className="review-empty">
      <Brain size={30} />
      <h2>Сейчас повторять нечего</h2>
      <State resource={stats}>
        {(s) => (
          <>
            <p>
              {s.tracked
                ? `Следующие карты вернутся ${when(s.nextDueAt) ?? 'позже'}. Чем больше ошибок в теме, тем чаще она попадается.`
                : 'Колода собирается из тем, в которых ты ошибаешься на уроках.'}
            </p>
            {s.weak.length > 0 && (
              <ul className="weak-tags inline">
                {s.weak.map((t) => (
                  <li key={t.id}>
                    <span>{t.name}</span>
                    <small>{counted(t.mistakes, 'ошибка', 'ошибки', 'ошибок')}</small>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </State>
      <a className="outline" href={link('catalog')}>
        К полке курсов
      </a>
    </div>
  );
}

function ReviewRound({ items, onAgain }) {
  const session = useSession();
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  if (!items.length) return <Nothing />;
  const item = items[index];
  if (!item)
    return (
      <div className="review-empty done">
        <Check size={30} />
        <h2>Повторение закончено</h2>
        <p>
          Верно {score} из {items.length}. Темы с ошибками вернутся скоро, остальные — позже.
        </p>
        <button className="primary" onClick={onAgain}>
          <RotateCcw size={15} /> Проверить, что ещё повторить
        </button>
      </div>
    );
  const next = (correct) => {
    if (correct) setScore((n) => n + 1);
    setIndex((n) => n + 1);
  };
  return (
    <div className="review">
      <div className="review-progress" aria-label={`Карта ${index + 1} из ${items.length}`}>
        {items.map((x, i) => (
          <span key={x.id + i} className={i < index ? 'done' : i === index ? 'now' : ''} />
        ))}
      </div>
      <ReviewCard
        key={item.id + ':' + index}
        item={item}
        onAnswered={() => session.reloadReview()}
        onNext={next}
      />
    </div>
  );
}

function ReviewCard({ item, onAnswered, onNext }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState([]);
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);

  async function send(request) {
    setBusy(true);
    setError('');
    try {
      const res = await request();
      setResult(res);
      onAnswered();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const head = (
    <div className="review-head">
      <span className="tag-chip">{item.tag.name}</span>
      <small>{counted(item.tag.mistakes, 'ошибка', 'ошибки', 'ошибок')} в теме</small>
    </div>
  );

  const verdict = result && (
    <div className={'verdict ' + (result.correct ? 'ok' : 'bad')} role="status">
      {result.correct ? <Check size={18} /> : <X size={18} />}
      <div>
        <strong>{result.correct ? 'Верно' : 'Пока не запомнилось'}</strong>
        {!result.correct && result.correctAnswer && item.kind !== 'card' && (
          <span>Правильный ответ: {result.correctAnswer}</span>
        )}
        {item.kind === 'card' && item.card.type === 'INPUT' && (
          <span>Ответ: {result.correctAnswer}</span>
        )}
        {result.explanation && <span>{result.explanation}</span>}
      </div>
    </div>
  );

  const nextButton = result && (
    <button className="primary" onClick={() => onNext(result.correct)} autoFocus>
      Следующая карта <ArrowRight size={15} />
    </button>
  );

  if (item.kind === 'card') {
    const card = item.card;
    if (card.type === 'THEORY')
      return (
        <article className="review-card">
          {head}
          <h2>{card.content}</h2>
          {!shown ? (
            <button className="primary" onClick={() => setShown(true)}>
              <Eye size={15} /> Показать ответ
            </button>
          ) : (
            <>
              <div className="card-answer">{card.answer}</div>
              {!result ? (
                <div className="actions">
                  <button disabled={busy} onClick={() => send(() => Api.reviewCard(card.id, { tagId: item.tag.id, remembered: false }))}>
                    <X size={15} /> Не вспомнил
                  </button>
                  <button className="primary" disabled={busy} onClick={() => send(() => Api.reviewCard(card.id, { tagId: item.tag.id, remembered: true }))}>
                    <Check size={15} /> Вспомнил
                  </button>
                </div>
              ) : (
                <>
                  {verdict}
                  {nextButton}
                </>
              )}
            </>
          )}
          {error && <p className="error" role="alert">{error}</p>}
        </article>
      );
    return (
      <article className="review-card">
        {head}
        <h2>{card.content}</h2>
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            if (result) return onNext(result.correct);
            if (!text.trim()) return setError('Введи ответ.');
            send(() => Api.reviewCard(card.id, { tagId: item.tag.id, answer: text.trim() }));
          }}
        >
          <label>
            Ответ
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} disabled={busy || Boolean(result)} autoComplete="off" autoFocus />
          </label>
          {!result && <button className="primary" disabled={busy}>Проверить</button>}
        </form>
        {verdict}
        {nextButton}
        {error && <p className="error" role="alert">{error}</p>}
      </article>
    );
  }

  const ex = item.exercise;
  const multi = ex.type === 'MULTIPLE_CHOICE';
  const correctIds = new Set(result?.correctOptionIds ?? []);
  return (
    <article className="review-card">
      {head}
      <small className="muted">
        {ex.course.name}, {ex.lessonName}
      </small>
      <h2>{ex.title}</h2>
      {plain(ex.description) !== plain(ex.title) && (
        <div className="prose">
          <Md>{ex.description}</Md>
        </div>
      )}
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (result) return;
          let answer;
          if (ex.type === 'TEXT_INPUT') {
            if (!text.trim()) return setError('Введи ответ.');
            answer = { text: text.trim() };
          } else {
            if (!selected.length) return setError('Выбери вариант ответа.');
            answer = multi ? { option_ids: selected } : { option_id: selected[0] };
          }
          send(() => Api.reviewExercise(ex.id, item.tag.id, answer));
        }}
      >
        {ex.type === 'TEXT_INPUT' ? (
          <label>
            Ответ
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} disabled={busy || Boolean(result)} autoComplete="off" />
          </label>
        ) : (
          <div role={multi ? 'group' : 'radiogroup'} aria-label="Варианты ответа">
            {ex.exerciseOptions.map((o) => (
              <label
                className={'check' + (result ? (correctIds.has(o.id) ? ' right' : selected.includes(o.id) ? ' wrong' : '') : '')}
                key={o.id}
              >
                <input
                  type={multi ? 'checkbox' : 'radio'}
                  name={ex.id}
                  disabled={busy || Boolean(result)}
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
        {!result && (
          <button className="primary" disabled={busy}>
            Проверить
          </button>
        )}
      </form>
      {verdict}
      {nextButton}
      {error && <p className="error" role="alert">{error}</p>}
    </article>
  );
}
