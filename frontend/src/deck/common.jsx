import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowUpRight, Inbox, RotateCw } from 'lucide-react';
import { api } from '../api/client.js';

export const link = (...parts) =>
  '#/' + parts.filter(Boolean).map(encodeURIComponent).join('/');
export const go = (...parts) => {
  location.hash = link(...parts);
};
export function usePath() {
  const read = () =>
    location.hash.slice(1).split('/').filter(Boolean).map(decodeURIComponent);
  const [path, set] = useState(read);
  useEffect(() => {
    const change = () => {
      const apply = () => {
        set(read());
        window.scrollTo(0, 0);
      };
      if (
        document.startViewTransition &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        document.startViewTransition(() => flushSync(apply));
      else apply();
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  return path;
}
export function useData(path) {
  const [revision, refresh] = useState(0);
  const [state, set] = useState({});
  const sequence = useRef(0);
  useEffect(() => {
    const id = ++sequence.current;
    if (path)
      api(path).then(
        (data) => {
          if (sequence.current === id) set({ path, data });
        },
        (error) => {
          if (sequence.current === id) set({ path, error: error.message });
        },
      );
    return () => {
      sequence.current++;
    };
  }, [path, revision]);
  return {
    ...(state.path === path ? state : {}),
    reload: () => refresh((n) => n + 1),
  };
}
export function State({ resource, children }) {
  if (resource.error)
    return (
      <div className="notice" role="alert">
        {resource.error}{' '}
        <button onClick={resource.reload}>
          <RotateCw size={14} /> Повторить
        </button>
      </div>
    );
  if (resource.data == null)
    return (
      <div className="skeleton" role="status" aria-label="Загрузка">
        <span />
        <span />
        <span />
      </div>
    );
  return children(resource.data);
}
export function Form({
  onSave,
  children,
  label = 'Сохранить',
  secondary,
  after,
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [ok, setOk] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    setOk(false);
    try {
      await onSave(data);
      setOk(true);
      after?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit} onChange={() => setOk(false)}>
      <fieldset disabled={busy}>{children}</fieldset>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {busy ? 'Сохранение…' : label}
        </button>
        {secondary}
        {ok && <small role="status">Готово</small>}
      </div>
    </form>
  );
}
export function PageHead({ section, title, children }) {
  return (
    <div className="pagehead">
      <div>
        {section && <div className="kicker">{section}</div>}
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  );
}
export function Empty({ children }) {
  return (
    <p className="empty">
      <Inbox size={20} />
      {children}
    </p>
  );
}
export function Row({ href, title, meta }) {
  return (
    <a className="row" href={href}>
      <span>
        <strong>{title}</strong>
        {meta && <small>{meta}</small>}
      </span>
      <ArrowUpRight size={17} />
    </a>
  );
}
export const statuses = {
  DRAFT: 'Черновик',
  PENDING_REVIEW: 'Проверяет ИИ',
  PUBLISHED: 'Опубликован',
  CHANGES_REQUESTED: 'На доработке',
};
export const mutate = (path, method, body) => api(path, { method, body });
