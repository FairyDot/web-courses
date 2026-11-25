import React, { useEffect, useRef, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { api } from './api.js';

export function ContentEditor({courseId, moduleId, user, onSaved}) {
  const [course,setCourse]=useState(null), [open,setOpen]=useState(false);
  const [name,setName]=useState(''),[position,setPosition]=useState('1');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const lock=useRef(false), trigger=useRef(null);
  const eligible=['ADMIN','AUTHOR'].includes(user.role);
  useEffect(()=>{let active=true;if(eligible)api('/course/'+courseId).then(c=>{if(active)setCourse(c);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[courseId,eligible]);
  if(!eligible)return null;
  if(!course)return error?<p role="alert">Не удалось загрузить настройки: {error}</p>:null;
  if(user.role!=='ADMIN' && course.authorId!==user.id)return null;
  const target=moduleId?course.modules.find(m=>m.id===moduleId):course;
  if(!target)return null;
  const label=moduleId?'Редактировать модуль':'Редактировать курс';
  async function show(){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');setNotice('');
    try{const latest=await api('/course/'+courseId);const item=moduleId?latest.modules.find(m=>m.id===moduleId):latest;if(!item)throw new Error('Модуль не найден');setCourse(latest);setName(item.name);setPosition(String(item.position??1));setOpen(true);}catch(e){setError(e.message);}finally{lock.current=false;setBusy(false);}
  }
  function close(){setOpen(false);setError('');trigger.current?.focus();}
  async function submit(e){
    e.preventDefault();if(lock.current)return;
    const title=name.trim(), order=Number(position);
    if([...title].length<(moduleId?3:2) || (!moduleId && [...title].length>50)){setError(moduleId?'Минимум 3 символа в названии.':'Название курса: от 2 до 50 символов.');return;}
    if(moduleId && (!Number.isSafeInteger(order)||order<1||order>2147483647)){setError('Позиция должна быть целым положительным числом до 2147483647.');return;}
    lock.current=true;setBusy(true);setError('');
    try{
      const item=await api('/course/'+courseId+(moduleId?'/module/'+moduleId:''),moduleId?{name:title,position:order}:{name:title},'PATCH');
      const modules=moduleId?course.modules.map(m=>m.id===moduleId?{...m,...item}:m).sort((a,b)=>a.position-b.position):course.modules;
      setCourse(moduleId?{...course,modules}:{...course,...item});
      onSaved(courseId,moduleId,item,modules.map(m=>m.id));
      close();setNotice('Изменения сохранены.');
    }catch(e){setError(e.message);}finally{lock.current=false;setBusy(false);}
  }
  return <div className="content-editor"><button ref={trigger} className="edit-content-button" disabled={busy||open} onClick={show}><Pencil size={16}/>{label}</button>
    {notice && <p role="status" className="module-created">{notice}</p>}
    {!open && error && <p role="alert">{error}</p>}
    {open && <form className="module-create-form" onSubmit={submit}><div className="module-lessons-heading"><h2>{label}</h2><button type="button" onClick={close} disabled={busy} aria-label="Закрыть редактирование"><X size={20}/></button></div>
      <div className="module-form-fields"><label>Название<input autoFocus required minLength={moduleId?3:2} maxLength={moduleId?undefined:50} value={name} onChange={e=>setName(e.target.value)} disabled={busy}/></label>
      {moduleId && <label>Позиция<input required type="number" min="1" max="2147483647" step="1" value={position} onChange={e=>setPosition(e.target.value)} disabled={busy}/></label>}</div>
      {moduleId && <p className="module-editor-note">Позиции других модулей автоматически не изменяются.</p>}
      {error && <p role="alert">{error}</p>}<div className="module-form-actions"><button className="primary" disabled={busy}>{busy?'Сохраняем…':'Сохранить'}</button><button type="button" onClick={close} disabled={busy}>Отмена</button></div>
    </form>}
  </div>;
}
