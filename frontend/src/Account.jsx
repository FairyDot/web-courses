import React, { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { api, authenticate, refresh, logout } from './api.js';
import './account.css';

function Exercise({id, done, complete}) {
  const [item,setItem] = useState(null), [answer,setAnswer] = useState({}), [message,setMessage] = useState(''), [busy,setBusy] = useState(false);
  useEffect(() => { api('/exercise/'+id).then(setItem).catch(e=>setMessage(e.message)); },[id]);
  async function submit(e) {
    e.preventDefault(); if (busy || done) return; setBusy(true);
    try {
      const result=await api('/attempts',{exerciseId:id,exerciseAnswer:answer});
      if(result.status==='PASSED') complete();
      setMessage(result.status==='PASSED'?'Верно!':'Пока неверно. Попробуй ещё раз.');
    } catch(e){setMessage(e.message);} finally{setBusy(false);}
  }
  return <form onSubmit={submit} onChange={()=>setMessage('')}><h3>{item?.description || item?.title || 'Задание'}</h3>
    {item?.type==='TEXT_INPUT' ? <input aria-label="Твой ответ" disabled={busy || done} required value={answer.text ?? ''} onChange={e=>setAnswer({text:e.target.value})}/> :
    item?.exerciseOptions.map(o=><label className="option" key={o.id}>
      <input disabled={busy || done} type={item.type==='MULTIPLE_CHOICE'?'checkbox':'radio'} name={id} onChange={e=>{
        if(item.type==='MULTIPLE_CHOICE') {
          const ids=answer.option_ids ?? [];
          setAnswer({option_ids:e.target.checked?[...ids,o.id]:ids.filter(x=>x!==o.id)});
        } else setAnswer({option_id:o.id});
      }}/>{o.option}</label>)}
    <button className="primary" disabled={busy || done || !(answer.option_id || answer.option_ids?.length || answer.text?.trim())}>{done?'Выполнено':'Проверить ответ'}</button>
    <span role="status">{message}</span></form>;
}

function LiveLesson({lesson, mark}) {
  const [blocks,setBlocks]=useState(null), [error,setError]=useState('');
  useEffect(()=>{api('/course/lesson/'+lesson.id).then(data=>setBlocks(data.lesson.lessonBlocks)).catch(e=>setError(e.message));},[lesson.id]);
  async function read(block) {
    try {await api('/course/lesson/'+lesson.id+'/blocks/'+block.id+'/complete',undefined,'POST'); mark(block.id);}
    catch(e){setError(e.message);}
  }
  return <><h1>{lesson.name}</h1>{error && <p role="alert">{error}</p>}{!blocks && !error && 'Загрузка урока…'}
    <div className="account-columns">{['TEXT','EXERCISE'].map(type=><section key={type}>{blocks?.filter(b=>b.type===type).map(b=>{
      const done=lesson.completedIds.includes(b.id);
      return <article className="paper" key={b.id}>{type==='TEXT'?<><div className="markdown"><Markdown>{b.content}</Markdown></div>
        <button className="read-button" disabled={done} onClick={()=>read(b)}>{done?'Прочитано':'Отметить прочитанным'}</button></>:
        <Exercise id={b.exerciseId} done={done} complete={()=>mark(b.id)}/>}</article>;
    })}</section>)}</div></>;
}

export function Account({back}) {
  const [user,setUser]=useState(null),[courses,setCourses]=useState([]),[mode,setMode]=useState('login');
  const [busy,setBusy]=useState(true),[error,setError]=useState(''),[tabs,setTabs]=useState([]),[active,setActive]=useState(null);
  async function load(){
    const [u,c]=await Promise.all([api('/auth/me'),api('/user/me/progress')]); setUser(u);setCourses(c);
  }
  useEffect(()=>{refresh().then(load).catch(e=>{if(e.status!==401)setError(e.message);}).finally(()=>setBusy(false));},[]);
  async function sign(e){
    e.preventDefault();setError('');setBusy(true);
    try{await authenticate(mode,Object.fromEntries(new FormData(e.currentTarget)));await load();}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  async function exit(){
    try{await logout();setUser(null);setCourses([]);setTabs([]);setActive(null);setError('');}
    catch(e){setError(e.message);}
  }
  const all=courses.flatMap(c=>c.modules.flatMap(m=>m.lessons));
  function open(id){setTabs(t=>t.includes(id)?t:[...t,id]);setActive(id);}
  function mark(id, block){setCourses(cs=>cs.map(c=>({...c,modules:c.modules.map(m=>({...m,lessons:m.lessons.map(l=>
    l.id===id && !l.completedIds.includes(block)?{...l,completedIds:[...l.completedIds,block]}:l)}))})));}
  return <div className="account"><header className="topbar"><img src="/brand/web-trophy.svg" width="42" alt=""/><img src="/brand/wordmark.svg" width="130" alt="Свой стек"/>
    <button onClick={back}>Демо-курс</button>{user && <button onClick={exit}>Выйти</button>}</header>
    {error && <p role="alert">{error}</p>}
    {!user ? <section className="account-login paper"><h1>Личный кабинет</h1><p>Войди, чтобы сохранять прогресс курса.</p>
      <form onSubmit={sign}>{mode==='register' && <label>Имя<input name="name" required minLength={2} maxLength={24}/></label>}
      <label>Почта<input name="email" type="email" autoComplete="username" required/></label>
      <label>Пароль<input name="password" minLength={mode === 'register' ? 6 : undefined} maxLength={mode === 'register' ? 128 : undefined} type="password" autoComplete={mode==='register'?'new-password':'current-password'} required/></label>
      <button className="primary" disabled={busy}>{busy?'Подождите…':mode==='login'?'Войти':'Зарегистрироваться'}</button></form>
      <button onClick={()=>{setMode(mode==='login'?'register':'login');setError('');}}>{mode==='login'?'Создать аккаунт':'Уже есть аккаунт'}</button></section> :
      <><nav className="tabs" aria-label="Открытые уроки"><button aria-current={!active?'page':undefined} onClick={()=>setActive(null)}>Мой прогресс</button>
      {tabs.map(id=><div className="tab" key={id}><button aria-current={active===id?'page':undefined} onClick={()=>setActive(id)}>{all.find(l=>l.id===id)?.name}</button>
      <button aria-label={'Закрыть вкладку ' + all.find(l=>l.id===id)?.name} onClick={()=>{setTabs(t=>t.filter(x=>x!==id));if(active===id)setActive(null);}}>×</button></div>)}</nav>
      <main className="account-page" hidden={!!active}><h1>{user.name}</h1><p>{user.email}</p><h2>Мой прогресс</h2>
      {!courses.length && <p>В каталоге пока нет курсов.</p>}{courses.map(c=>{
        const rows=c.modules.flatMap(m=>m.lessons),total=rows.reduce((s,l)=>s+l.total,0),done=rows.reduce((s,l)=>s+l.completedIds.length,0);
        const pct=total?Math.floor(100*done/total):0;
        return <article className="paper" key={c.id}><h2>{c.name}</h2><strong>{pct}%</strong> · {done} из {total} блоков <progress max="100" value={pct} aria-label={c.name}/>
        {c.modules.map(m=><details key={m.id}><summary>{m.name}</summary>{m.lessons.map(l=><button key={l.id} className="overview-row" onClick={()=>open(l.id)}>{l.name}<small>{l.completedIds.length}/{l.total}</small></button>)}</details>)}</article>;
      })}</main>
      {tabs.map(id=><main className="account-page" key={id} hidden={active!==id}><LiveLesson lesson={all.find(l=>l.id===id)} mark={block=>mark(id,block)}/></main>)}</>}
  </div>;
}
