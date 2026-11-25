import React, { useEffect, useRef, useState } from 'react';
import { Plus, X, Trash2 } from 'lucide-react';
import { api } from './api.js';

export function ModuleCreator({ courseId, user, onCreated, onDeleted }) {
  const [course, setCourse] = useState(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('1');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const lock = useRef(false);
  const trigger = useRef(null);
  const eligible = ['AUTHOR', 'ADMIN'].includes(user.role);

  async function load() {
    setLoading(true); setError('');
    try { setCourse(await api('/course/' + courseId)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    if (!eligible) return;
    let active = true;
    api('/course/' + courseId).then(data => { if (active) setCourse(data); })
      .catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [courseId, eligible]);

  if (!eligible) return null;
  if (loading) return <p className="module-editor-note">Проверяем доступ к редактированию…</p>;
  if (!course) return <div className="module-editor-note"><p role="alert">{error}</p><button onClick={load}>Повторить проверку доступа</button></div>;
  if (user.role !== 'ADMIN' && course.authorId !== user.id) return null;

  function show() {
    setPosition(String(Math.max(0, ...course.modules.map(m => m.position)) + 1));
    setName(''); setError(''); setNotice(''); setOpen(true);
  }
  function close() { setOpen(false); setError(''); trigger.current?.focus(); }
  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    const title = name.trim();
    const order = Number(position);
    if ([...title].length < 3) { setError('Название должно содержать минимум 3 символа.'); return; }
    if (!Number.isSafeInteger(order) || order < 1 || order > 2147483647) { setError('Укажи целую положительную позицию до 2147483647.'); return; }
    lock.current = true; setPending(true); setError('');
    try {
      const created = await api('/course/' + courseId + '/module', { name: title, position: order });
      const modules = [...course.modules, { ...created, lessons: [] }].sort((a,b) => a.position - b.position);
      setCourse({ ...course, modules });
      onCreated(created, modules.map(m => m.id));
      setNotice('Модуль «' + created.name + '» добавлен.');
      close();
    } catch (e) { setError(e.message); }
    finally { lock.current = false; setPending(false); }
  }
  async function deleteCourse() {
    if (lock.current) return;
    if (!window.confirm('Удалить курс «' + course.name + '»? Это действие нельзя отменить.' + (course.modules.length ? '\nКурс содержит модули. Текущий сервер может запретить его удаление.' : ''))) return;
    lock.current = true; setDeleting(true); setDeleteError('');
    try {
      await api('/course/' + courseId, undefined, 'DELETE');
      onDeleted(courseId);
    } catch (e) {
      setDeleteError(e.status >= 500
        ? 'Сервер не смог удалить курс. Если в нём есть модули, удаление может блокироваться связанными записями.'
        : e.message);
    } finally { lock.current = false; setDeleting(false); }
  }
  return <div className="module-editor">
    <div className="course-manage-actions"><button ref={trigger} className="primary" onClick={show} disabled={open || deleting} aria-expanded={open} aria-controls="create-module-form"><Plus size={17}/>Добавить модуль</button><button className="delete-course-button" disabled={pending || deleting} onClick={deleteCourse}><Trash2 size={16}/>{deleting?'Удаляем…':'Удалить курс'}</button></div>
    {deleteError && <p role="alert">{deleteError}</p>}
    {notice && <p className="module-created" role="status">{notice}</p>}
    {open && <form id="create-module-form" className="module-create-form" onSubmit={submit} aria-labelledby="create-module-title">
      <div className="module-lessons-heading"><h2 id="create-module-title">Новый модуль</h2><button type="button" disabled={pending || deleting} aria-label="Закрыть форму" onClick={close}><X size={20}/></button></div>
      <div className="module-form-fields"><label>Название<input autoFocus required minLength={3} value={name} disabled={pending || deleting} onChange={e=>setName(e.target.value)} placeholder="Например, Основы HTML"/></label>
      <label>Позиция<input required type="number" min="1" max="2147483647" step="1" value={position} disabled={pending || deleting} onChange={e=>setPosition(e.target.value)}/></label></div>
      <p className="module-editor-note">Позиция определяет порядок в программе. По умолчанию — после последнего модуля. Другие модули автоматически не сдвигаются.</p>
      {error && <p role="alert">{error}</p>}
      <div className="module-form-actions"><button className="primary" disabled={pending || deleting}>{pending?'Сохраняем…':'Создать модуль'}</button><button type="button" disabled={pending || deleting} onClick={close}>Отмена</button></div>
    </form>}
  </div>;
}
