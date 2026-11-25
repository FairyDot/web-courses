import React, { useEffect, useState } from 'react';
import { BookOpen, Layers3, UserRound, Trophy, Flag, Plus, LogOut, X, LibraryBig, Search, ArrowUpRight, ChevronRight } from 'lucide-react';
import { api, authenticate, refresh, logout } from './api.js';
import { LiveLesson } from './Account.jsx';
import './portal.css';
import { ContentEditor } from './ContentEditor.jsx';
import { ModuleCreator } from './ModuleCreator.jsx';

const pluralRules = new Intl.PluralRules('ru');
function counted(value, one, few, many) {
  const form = { one, few, many, other: many }[pluralRules.select(value)];
  return `${value} ${form}`;
}

function totals(course) {
  const lessons=course.modules.flatMap(m=>m.lessons);
  return { lessons:lessons.length, finished:lessons.filter(l=>l.total>0 && l.completedIds.length===l.total).length,
    blocks:lessons.reduce((n,l)=>n+l.total,0), done:lessons.reduce((n,l)=>n+l.completedIds.length,0) };
}

function SignIn({onSubmit,busy}) {
  const [register,setRegister]=useState(false);
  return <main className="auth-page"><section className="paper account-login" aria-labelledby="auth-title">
    <div className="auth-prompt" aria-hidden="true"><span>~/свой-стек</span><b>{register?'$ sign up':'$ sign in'}</b></div>
    <div className="auth-switch" aria-label="Действие с аккаунтом"><button type="button" aria-pressed={!register} disabled={busy} onClick={()=>setRegister(false)}>Вход</button><button type="button" aria-pressed={register} disabled={busy} onClick={()=>setRegister(true)}>Регистрация</button></div>
    <h1 id="auth-title">{register?'Начни свой стек':'С возвращением'}</h1><p className="auth-description">{register?'Создай аккаунт, чтобы проходить курсы и сохранять прогресс.':'Войди, чтобы продолжить с того места, где остановился.'}</p>
    <form onSubmit={e=>{e.preventDefault();onSubmit(register?'register':'login',Object.fromEntries(new FormData(e.currentTarget)));}}>
    {register && <label>Имя<input name="name" autoComplete="name" placeholder="Как тебя зовут?" required minLength={2} maxLength={24}/></label>}
    <label>Почта<input name="email" type="email" placeholder="you@example.com" autoComplete="username" required/></label>
    <label>Пароль<input name="password" type="password" placeholder={register?'Минимум 6 символов':'Твой пароль'} autoComplete={register?'new-password':'current-password'} minLength={register?6:undefined} maxLength={register?128:undefined} required/></label>
    <button className="primary" disabled={busy}>{busy?'Подожди…':register?'Создать аккаунт':'Войти в аккаунт'}</button></form>
    <a className="auth-back" href="#">← Вернуться к курсам</a></section></main>;

}

export function Portal(){
  const [page,route]=useState(location.hash.slice(1));
  const [query,setQuery]=useState('');
  const [catalog,setCatalog]=useState(null),[courses,setCourses]=useState([]),[user,setUser]=useState(null);
  const [tabs,setTabs]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState('');
  const courseId=page.startsWith('course/')?page.slice(7):null;
  const moduleId=page.startsWith('module/')?page.slice(7):null;
  const moduleCourse=courses.find(c=>c.modules.some(m=>m.id===moduleId));
  const currentModule=moduleCourse?.modules.find(m=>m.id===moduleId);
  const lessonId=page.startsWith('lesson/')?page.slice(7):null;
  const current=courses.find(c=>c.id===courseId);
  const all=courses.flatMap(c=>c.modules.flatMap(m=>m.lessons));
  const lesson=all.find(l=>l.id===lessonId);
  const author=['AUTHOR','ADMIN'].includes(user?.role);
  const home=!courseId && !moduleId && !lessonId && !['account','new'].includes(page);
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
  useEffect(()=>{document.title=(home?'Каталог курсов':lesson?.name || currentModule?.name || current?.name || (page==='new'?'Добавить курс':'Мой стек'))+' · Свой стек';},[page,lesson,current,currentModule]);
  async function run(action){setBusy(true);setError('');try{await action();}catch(e){setError(e.message);}finally{setBusy(false);}}
  function mark(id,block){setCourses(cs=>cs.map(c=>({...c,modules:c.modules.map(m=>({...m,lessons:m.lessons.map(l=>
    l.id===id && !l.completedIds.includes(block)?{...l,completedIds:[...l.completedIds,block]}:l)}))})));}
  function moduleCreated(created, orderedIds) {
    setCourses(cs=>cs.map(c=>c.id===created.courseId?{...c,modules:[...c.modules,{...created,lessons:[]}].sort((a,b)=>orderedIds.indexOf(a.id)-orderedIds.indexOf(b.id))}:c));
    setCatalog(cs=>cs?.map(c=>c.id===created.courseId?{...c,moduleCount:c.moduleCount+1}:c));

  }
  function contentSaved(id, moduleId, item, orderedIds) {
    setCourses(cs=>cs.map(c=>c.id!==id?c:moduleId?{...c,modules:c.modules.map(m=>m.id===moduleId?{...m,name:item.name,position:item.position}:m).sort((a,b)=>orderedIds.indexOf(a.id)-orderedIds.indexOf(b.id))}:{...c,name:item.name}));
    if(!moduleId)setCatalog(cs=>cs?.map(c=>c.id===id?{...c,name:item.name}:c));
  }
  function courseDeleted(id) {
    const lessonIds=new Set(courses.find(c=>c.id===id)?.modules.flatMap(m=>m.lessons.map(l=>l.id)) ?? []);
    setTabs(t=>t.filter(lessonId=>!lessonIds.has(lessonId)));
    setCourses(cs=>cs.filter(c=>c.id!==id));
    setCatalog(cs=>cs?.filter(c=>c.id!==id));
    location.hash='';
  }
  const go=id=>{location.hash=id;};
  const filteredCatalog=(catalog ?? []).filter(c=>c.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const started=courses.filter(c=>totals(c).done>0);
  return <div className="account portal"><header className="topbar"><a className="brand" href="#" aria-label="Свой стек — главная"><img src="/brand/web-trophy.svg" width="42" alt=""/><img src="/brand/wordmark.svg" width="130" alt=""/></a>
    <nav className="header-nav" aria-label="Основная навигация"><a href="#" aria-current={home?'page':undefined}><LibraryBig size={16}/>Курсы</a><span className="header-code" aria-hidden="true">learn<span> → </span>practice<span> → </span>level up</span></nav><a className="profile-link" href="#account" aria-label={user?'Мой стек — личный кабинет':'Войти в аккаунт'}><span className="profile-terminal" aria-hidden="true">&gt;_</span><span>{user?'мой стек':'войти'}<span className="profile-parens">()</span></span></a></header>
    {error && <p role="alert">{error}</p>}
    {tabs.length>0 && user && <nav className="tabs" aria-label="Открытые уроки">{tabs.map(id=>{
      const name=all.find(l=>l.id===id)?.name;
      return <div className="tab" key={id}><a href={'#lesson/'+id} aria-current={lessonId===id?'page':undefined}>{name}</a>
      <button aria-label={'Закрыть '+name} onClick={()=>{const rest=tabs.filter(t=>t!==id);setTabs(rest);if(lessonId===id)go(rest.length?'lesson/'+rest.at(-1):'');}}><X size={14}/></button></div>;
    })}</nav>}
    {home?<main className="account-page portal-page catalog-page"><div className="page-heading"><div><span className="section-kicker">УЧИСЬ. ПРОБУЙ. СОБИРАЙ СВОЙ СТЕК.</span><h1>Каталог курсов</h1><p className="page-description">Выбери тему и начни с первого урока.</p></div><a className="primary" href="#new"><Plus size={17}/>Добавить курс</a></div>
      <div className="catalog-toolbar"><label className="catalog-search"><Search size={20}/><input type="search" aria-label="Поиск курсов" placeholder="Найти курс по названию" value={query} onChange={e=>setQuery(e.target.value)}/></label><span aria-live="polite">Найдено курсов: {filteredCatalog.length}</span></div>
      {catalog===null?(error?<button onClick={()=>run(list)}>Повторить загрузку</button>:<p>Загрузка каталога…</p>):filteredCatalog.length===0?<div className="catalog-empty"><Search size={32}/><h2>{query?'Ничего не нашлось':'Курсы скоро появятся'}</h2><p>{query?'Попробуй другое название или сократи запрос.':'Здесь будут курсы, доступные для изучения.'}</p>{query && <button onClick={()=>setQuery('')}>Сбросить поиск</button>}</div>:
      <div className="catalog-grid">{filteredCatalog.map((c,index)=><a className="catalog-card" href={'#course/'+c.id} key={c.id}><div className={'card-cover cover-tone-'+index%4}><><span className="cover-code" aria-hidden="true">{'</>'}</span><BookOpen size={40}/></><span className="cover-label">СВОЙ СТЕК / КУРС</span></div><div className="course-caption"><small>{counted(c.moduleCount, 'модуль', 'модуля', 'модулей')} · {counted(c.lessonCount, 'урок', 'урока', 'уроков')}</small><h2>{c.name}</h2><span className="course-action">Открыть курс <ArrowUpRight size={18}/></span></div></a>)}</div>}</main>:
      !user?(busy?<p className="portal-page">Загрузка…</p>:<SignIn busy={busy} onSubmit={(mode,body)=>run(async()=>{await authenticate(mode,body);await personal();})}/>):
      page==='new'?<main className="account-page portal-page"><a href="#">Каталог курсов</a><h1>Добавить курс</h1>{author?<form className="paper" onSubmit={e=>{e.preventDefault();const name=new FormData(e.currentTarget).get('name').trim();if(name.length<2){setError('Введите минимум два символа');return;}run(async()=>{const c=await api('/course',{name});await Promise.all([list(),personal()]);go('course/'+c.id);});}}>
      <label>Название курса<input required minLength={2} maxLength={50} name="name"/></label><button className="primary" disabled={busy}>Создать курс</button></form>:<p>Создавать курсы могут авторы и администраторы.</p>}</main>:
      page==='account'?<main className="account-page portal-page"><section className="identity"><img className="index-art" src="/illustrations/skill-index.jpg" alt=""/><div className="avatar">{user.name.slice(0,1).toUpperCase()}</div><div><h1>{user.name}</h1><span>{user.email}</span></div><button title="Выйти" aria-label="Выйти" onClick={()=>run(async()=>{await logout();setUser(null);setCourses([]);setTabs([]);go('');})}><LogOut/></button></section>
      <div className="stats">{[[LibraryBig,'Курсов начато',started.length],[Flag,'Уроков пройдено',courses.reduce((n,c)=>n+totals(c).finished,0)],[Trophy,'Блоков завершено',courses.reduce((n,c)=>n+totals(c).done,0)]].map(([Icon,label,value])=><div key={label}><Icon/><strong>{value}</strong><span>{label}</span></div>)}</div>
      <h2>Мои курсы</h2>{!started.length && <div className="paper"><BookOpen/><p>Открой урок и заверши первый блок. Здесь появится твой прогресс.</p><a href="#">Перейти к каталогу</a></div>}{started.map(c=>{const t=totals(c);return <a className="progress-card" href={'#course/'+c.id} key={c.id}><strong>{c.name}</strong><span>Блоки: {t.done} из {t.blocks}</span><progress value={t.done} max={t.blocks}/></a>;})}</main>:
      moduleId?<main className="account-page portal-page module-page"><a className="back-link" href={moduleCourse?'#course/'+moduleCourse.id:'#'}>← {moduleCourse?'К программе курса':'Все курсы'}</a>
      {currentModule?<><div className="page-heading"><div><span className="section-kicker">{moduleCourse.name} / МОДУЛЬ {String(moduleCourse.modules.findIndex(m=>m.id===moduleId)+1).padStart(2,'0')}</span><h1>{currentModule.name}</h1><p className="page-description">{counted(currentModule.lessons.length,'урок','урока','уроков')} · Выбери урок, чтобы продолжить.</p></div></div>
      <ContentEditor key={moduleId} courseId={moduleCourse.id} moduleId={moduleId} user={user} onSaved={contentSaved}/><section className="module-lessons" aria-label="Уроки модуля">{currentModule.lessons.length===0?<div className="catalog-empty"><BookOpen size={32}/><h2>Уроки пока не добавлены</h2><p>Здесь появятся уроки этого модуля.</p></div>:currentModule.lessons.map((l,index)=><a className="lesson-list-item" key={l.id} href={'#lesson/'+l.id}><span className="lesson-number">{String(index+1).padStart(2,'0')}</span><strong>{l.name}</strong><small>{l.total>0 && l.completedIds.length===l.total?'Пройдено':`Блоки: ${l.completedIds.length}/${l.total}`}</small><ChevronRight size={18}/></a>)}</section></>:<h1>Модуль не найден</h1>}</main>:
      courseId?<main className="account-page portal-page"><a className="back-link" href="#">← Все курсы</a><div className="page-heading course-heading"><div><span className="section-kicker">ПРОГРАММА КУРСА</span><h1>{current?.name || 'Курс не найден'}</h1><p className="page-description">Выбери модуль, чтобы перейти к урокам.</p></div><span className="course-count"><Layers3 size={18}/>{counted(current?.modules.length ?? 0, 'модуль', 'модуля', 'модулей')}</span></div>
      {current && <ContentEditor key={'edit-'+courseId} courseId={courseId} user={user} onSaved={contentSaved}/>}
      {current && <ModuleCreator key={courseId} courseId={courseId} user={user} onCreated={moduleCreated} onDeleted={courseDeleted}/>}
      {current?.modules.length===0 && <div className="catalog-empty"><Layers3 size={32}/><h2>Программа пока пуста</h2><p>В этом курсе ещё нет модулей.</p></div>}
      <div className="module-grid">{current?.modules.map((m,index)=>{const count=m.lessons.filter(l=>l.total>0 && l.completedIds.length===l.total).length;return <a key={m.id} className="module-card" href={'#module/'+m.id}><div className="module-card-top"><span>МОДУЛЬ {String(index+1).padStart(2,'0')}</span><Layers3 size={22}/></div><h2>{m.name}</h2><span className="module-meta">{counted(m.lessons.length, 'урок', 'урока', 'уроков')} · пройдено: {count}</span><progress aria-label={'Прогресс модуля '+m.name} value={count} max={m.lessons.length || 1}/><span className="course-action">Перейти к урокам<ChevronRight size={18}/></span></a>;})}</div>
</main>:!lesson && <p>Урок не найден.</p>}
    {user && tabs.map(id=>{
      const course=courses.find(c=>c.modules.some(m=>m.lessons.some(l=>l.id===id)));
      const module=course?.modules.find(m=>m.lessons.some(l=>l.id===id));
      const ordered=course?.modules.flatMap(m=>m.lessons) ?? [];
      const index=ordered.findIndex(l=>l.id===id);
      if(index<0)return null;
      const next=ordered[index+1];
      const nextModule=next && course.modules.find(m=>m.lessons.some(l=>l.id===next.id));
      return <main className="account-page portal-page" hidden={lessonId!==id} key={id}><a href={'#module/'+module.id}>К урокам модуля</a><LiveLesson lesson={ordered[index]} mark={block=>mark(id,block)}/>
        <nav className="lesson-next" aria-label="Переход между уроками">{next?<><div><small>{nextModule.id!==module.id?'Далее: '+nextModule.name:'Следующий урок'}</small><strong>{next.name}</strong></div><a className="primary" href={'#lesson/'+next.id}>Следующий урок<ChevronRight size={18}/></a></>:<><div><small>Последний урок курса</small><strong>Вернись к программе, чтобы проверить прогресс.</strong></div><a className="primary" href={'#course/'+course.id}>К программе курса<ChevronRight size={18}/></a></>}</nav>
      </main>;
    })}

  </div>;
}
