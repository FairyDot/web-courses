import React, { useEffect, useState } from 'react';
import { BookOpen, Layers3, UserRound, Trophy, Flag, Plus, LogOut, X, LibraryBig } from 'lucide-react';
import { api, authenticate, refresh, logout } from './api.js';
import { LiveLesson } from './Account.jsx';
import './portal.css';

function totals(course) {
  const lessons=course.modules.flatMap(m=>m.lessons);
  return { lessons:lessons.length, finished:lessons.filter(l=>l.total>0 && l.completedIds.length===l.total).length,
    blocks:lessons.reduce((n,l)=>n+l.total,0), done:lessons.reduce((n,l)=>n+l.completedIds.length,0) };
}

function SignIn({onSubmit,busy}) {
  const [register,setRegister]=useState(false);
  return <section className="paper account-login"><img className="login-art" src="/illustrations/skill-index.jpg" alt=""/><h1>{register?'Создать аккаунт':'Вход в аккаунт'}</h1>
    <form onSubmit={e=>{e.preventDefault();onSubmit(register?'register':'login',Object.fromEntries(new FormData(e.currentTarget)));}}>
    {register && <label>Имя<input name="name" required minLength={2} maxLength={24}/></label>}
    <label>Почта<input name="email" type="email" autoComplete="username" required/></label>
    <label>Пароль<input name="password" type="password" autoComplete={register?'new-password':'current-password'} minLength={register?6:undefined} maxLength={register?128:undefined} required/></label>
    <button className="primary" disabled={busy}>{register?'Зарегистрироваться':'Войти'}</button></form>
    <button disabled={busy} onClick={()=>setRegister(!register)}>{register?'Уже есть аккаунт':'Создать аккаунт'}</button></section>;
}

export function Portal(){
  const [page,route]=useState(location.hash.slice(1));
  const [catalog,setCatalog]=useState(null),[courses,setCourses]=useState([]),[user,setUser]=useState(null);
  const [tabs,setTabs]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState('');
  const courseId=page.startsWith('course/')?page.slice(7):null;
  const lessonId=page.startsWith('lesson/')?page.slice(7):null;
  const current=courses.find(c=>c.id===courseId);
  const all=courses.flatMap(c=>c.modules.flatMap(m=>m.lessons));
  const lesson=all.find(l=>l.id===lessonId);
  const author=['AUTHOR','ADMIN'].includes(user?.role);
  const home=!courseId && !lessonId && !['account','new'].includes(page);
  async function list(){setCatalog(await api('/catalog'));}
  async function personal(){
    const [profile,data]=await Promise.all([api('/auth/me'),api('/user/me/progress')]);
    setCourses(data);setUser(profile);
  }
  useEffect(()=>{
    function changed(){route(location.hash.slice(1));setError('');}
    window.addEventListener('hashchange',changed);
    list().catch(e=>setError(e.message));
    refresh().then(personal).catch(e=>{if(e.status!==401)setError(e.message);}).finally(()=>setBusy(false));
    return ()=>window.removeEventListener('hashchange',changed);
  },[]);
  useEffect(()=>{if(lesson)setTabs(t=>t.includes(lesson.id)?t:[...t,lesson.id]);},[lesson?.id]);
  useEffect(()=>{document.title=(home?'Каталог курсов':lesson?.name || current?.name || (page==='new'?'Добавить курс':'Личный кабинет'))+' · Свой стек';},[page,lesson,current]);
  async function run(action){setBusy(true);setError('');try{await action();}catch(e){setError(e.message);}finally{setBusy(false);}}
  function mark(id,block){setCourses(cs=>cs.map(c=>({...c,modules:c.modules.map(m=>({...m,lessons:m.lessons.map(l=>
    l.id===id && !l.completedIds.includes(block)?{...l,completedIds:[...l.completedIds,block]}:l)}))})));}
  const go=id=>{location.hash=id;};
  const started=courses.filter(c=>totals(c).done>0);
  return <div className="account portal"><header className="topbar"><a className="brand" href="#" aria-label="Свой стек — главная"><img src="/brand/web-trophy.svg" width="42" alt=""/><img src="/brand/wordmark.svg" width="130" alt=""/></a>
    <a className="profile-link" href="#account"><UserRound size={18}/>Личный кабинет</a></header>
    {error && <p role="alert">{error}</p>}
    {tabs.length>0 && user && <nav className="tabs" aria-label="Открытые уроки">{tabs.map(id=>{
      const name=all.find(l=>l.id===id)?.name;
      return <div className="tab" key={id}><a href={'#lesson/'+id} aria-current={lessonId===id?'page':undefined}>{name}</a>
      <button aria-label={'Закрыть '+name} onClick={()=>{const rest=tabs.filter(t=>t!==id);setTabs(rest);if(lessonId===id)go(rest.length?'lesson/'+rest.at(-1):'');}}><X size={14}/></button></div>;
    })}</nav>}
    {home?<main className="account-page portal-page"><div className="page-heading"><h1>Каталог курсов</h1><a className="primary" href="#new"><Plus size={17}/>Добавить курс</a></div>
      {catalog===null?(error?<button onClick={()=>run(list)}>Повторить загрузку</button>:<p>Загрузка каталога…</p>):catalog.length===0?<p>Курсов пока нет.</p>:
      <div className="catalog-grid">{catalog.map(c=><a className="catalog-card" href={'#course/'+c.id} key={c.id}><div className="card-cover">{c.id === '11111111-1111-4111-8111-111111111111' ? <img src="/illustrations/html-workshop.jpg" alt="" /> : <BookOpen/>}</div><div className="course-caption"><small>Модулей: {c.moduleCount} · Уроков: {c.lessonCount}</small><h2>{c.name}</h2>{c.id === '11111111-1111-4111-8111-111111111111' && <p>От первого тега до структуры страницы. Читай примеры разметки и проверяй себя в заданиях.</p>}<span className="course-action">Открыть курс</span></div></a>)}</div>}</main>:
      !user?(busy?<p className="portal-page">Загрузка…</p>:<SignIn busy={busy} onSubmit={(mode,body)=>run(async()=>{await authenticate(mode,body);await personal();})}/>):
      page==='new'?<main className="account-page portal-page"><a href="#">Каталог курсов</a><h1>Добавить курс</h1>{author?<form className="paper" onSubmit={e=>{e.preventDefault();const name=new FormData(e.currentTarget).get('name').trim();if(name.length<2){setError('Введите минимум два символа');return;}run(async()=>{const c=await api('/course',{name});await Promise.all([list(),personal()]);go('course/'+c.id);});}}>
      <label>Название курса<input required minLength={2} maxLength={50} name="name"/></label><button className="primary" disabled={busy}>Создать курс</button></form>:<p>Создавать курсы могут авторы и администраторы.</p>}</main>:
      page==='account'?<main className="account-page portal-page"><section className="identity"><img className="index-art" src="/illustrations/skill-index.jpg" alt=""/><div className="avatar">{user.name.slice(0,1).toUpperCase()}</div><div><h1>{user.name}</h1><span>{user.email}</span></div><button title="Выйти" aria-label="Выйти" onClick={()=>run(async()=>{await logout();setUser(null);setCourses([]);setTabs([]);go('');})}><LogOut/></button></section>
      <div className="stats">{[[LibraryBig,'Курсов начато',started.length],[Flag,'Уроков пройдено',courses.reduce((n,c)=>n+totals(c).finished,0)],[Trophy,'Блоков завершено',courses.reduce((n,c)=>n+totals(c).done,0)]].map(([Icon,label,value])=><div key={label}><Icon/><strong>{value}</strong><span>{label}</span></div>)}</div>
      <h2>Мои курсы</h2>{!started.length && <div className="paper"><BookOpen/><p>Открой урок и заверши первый блок. Здесь появится твой прогресс.</p><a href="#">Перейти к каталогу</a></div>}{started.map(c=>{const t=totals(c);return <a className="progress-card" href={'#course/'+c.id} key={c.id}><strong>{c.name}</strong><span>{t.done} из {t.blocks} блоков</span><progress value={t.done} max={t.blocks}/></a>;})}</main>:
      courseId?<main className="account-page portal-page"><a href="#">Каталог курсов</a><h1>{current?.name || 'Курс не найден'}</h1>{current?.modules.length===0 && <p>В этом курсе пока нет модулей.</p>}{current?.modules.map(m=><section key={m.id} className="paper"><h2>{m.name}</h2>{m.lessons.map(l=><a className="overview-row" key={l.id} href={'#lesson/'+l.id}>{l.name}<small>{l.completedIds.length}/{l.total}</small></a>)}</section>)}</main>:!lesson && <p>Урок не найден.</p>}
    {user && tabs.map(id=><main className="account-page portal-page" hidden={lessonId!==id} key={id}><a href={'#course/'+courses.find(c=>c.modules.some(m=>m.lessons.some(l=>l.id===id)))?.id}>К программе курса</a><LiveLesson lesson={all.find(l=>l.id===id)} mark={block=>mark(id,block)}/></main>)}
  </div>;
}
