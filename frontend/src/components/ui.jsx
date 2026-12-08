import React, { useState } from 'react';

export function Loading({ children = 'Загружаем…' }) {
  return <p className="state-line" role="status"><span className="loader" aria-hidden="true" />{children}</p>;
}

export function ErrorNote({ message, onRetry, title = 'Не получилось загрузить' }) {
  return (
    <div className="error-note" role="alert">
      <strong>{title}</strong>
      <p>{message}</p>
      {onRetry && <button className="btn btn-ghost" onClick={onRetry}>Повторить</button>}
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Crumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Путь">
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {item.href ? <a href={item.href}>{item.label}</a> : <span aria-current="page">{item.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function EntityForm({ title, fields, submitLabel, onSubmit, onCancel, danger }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const body = {};
    for (const f of fields) {
      const raw = String(data[f.name] ?? '');
      body[f.name] = f.type === 'number' ? Number(raw) : raw.trim();
    }
    setBusy(true);
    setError('');
    try { await onSubmit(body); }
    catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <form className="entity-form" onSubmit={submit}>
      {title && <h3>{title}</h3>}
      <div className="entity-fields">
        {fields.map((f) => (
          <label key={f.name} className={f.multiline ? 'wide' : f.type === 'number' ? 'narrow' : ''}>
            {f.label}
            {f.multiline
              ? <textarea name={f.name} defaultValue={f.defaultValue} required={f.required} minLength={f.minLength} maxLength={f.maxLength} rows={3} disabled={busy} />
              : <input name={f.name} type={f.type ?? 'text'} defaultValue={f.defaultValue} required={f.required}
                  minLength={f.minLength} maxLength={f.maxLength} min={f.min} step={f.type === 'number' ? 1 : undefined}
                  autoComplete="off" disabled={busy} />}
            {f.hint && <small>{f.hint}</small>}
          </label>
        ))}
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="entity-actions">
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Сохраняем…' : submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>Отмена</button>}
        {danger}
      </div>
    </form>
  );
}

export function DeleteButton({ what, onDelete, children = 'Удалить', label }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run() {
    if (!window.confirm(`Удалить ${what}? Это действие нельзя отменить.`)) return;
    setBusy(true);
    setError('');
    try { await onDelete(); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return (
    <>
      <button type="button" className="btn btn-danger" onClick={run} disabled={busy} aria-label={label} title={label}>{busy ? 'Удаляем…' : children}</button>
      {error && <span className="field-error" role="alert">{error}</span>}
    </>
  );
}

export function AuthorBar({ children }) {
  return <div className="author-bar"><span className="author-label">Режим автора</span>{children}</div>;
}
