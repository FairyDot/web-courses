import { Account } from './Account.jsx';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpen, BookOpenText, BookMarked, Check, ChevronDown, ChevronRight, Columns2, CodeXml, FileText, Folder, FolderOpen, GraduationCap, Layers3, ListTree, Menu, Monitor, PanelTop, X } from 'lucide-react';
import { course, lessons, documents, completion } from './course.js';
import { Lesson, ScrollPane } from './Lesson.jsx';
import { persist, restore } from './storage.js';
import './style.css';

const pad = value => String(value).padStart(2, '0');
const docIcon = { course: BookMarked, module: FolderOpen, lesson: FileText };
const totalBlocks = lessons.reduce((sum, l) => sum + 1 + l.exercises.length, 0);

function Sidebar({ state, open, toggle, visible, dismiss }) {
  const completed = lessons.filter(l => completion(state.records[l.id]) === l.exercises.length + 1).length;
  const percent = Math.round(100 * lessons.reduce((sum,l) => sum + completion(state.records[l.id]), 0) / totalBlocks);
  return <>
    {visible && <button className="scrim" aria-label="Закрыть навигацию" onClick={dismiss}/>}
    <aside className={'sidebar ' + (visible ? 'shown' : '')} aria-label="Навигация по курсу">
      <div className="sidebar-top"><span className="eyebrow">Содержание курса</span><button className="mobile" onClick={dismiss} aria-label="Закрыть меню"><X/></button></div>
      <button className="course-link" onClick={() => open(course.key)}><span className="course-symbol"><CodeXml/></span><span><strong>{course.name}</strong><small>{course.modules.length} модуля · {lessons.length} уроков</small></span></button>
      <nav className="tree">{course.modules.map((module, i) => {
        const expanded = state.expanded.includes(module.key);
        return <div key={module.key} className="module-group">
          <div className={'mod-row ' + (state.active === module.key ? 'current' : '')}>
            <button className="mod-open" onClick={() => open(module.key)}><Folder size={16}/><span>{pad(i+1)}. {module.name}</span></button>
            <button className="expand" aria-label={(expanded ? 'Свернуть ' : 'Развернуть ') + module.name} aria-expanded={expanded} onClick={() => toggle(module.key)}>{expanded ? <ChevronDown/> : <ChevronRight/>}</button>
          </div>
          {expanded && <div className="branches">{lessons.filter(l => l.module.key === module.key).map(l =>
            <button key={l.id} className={'leaf ' + (state.active === l.id ? 'current' : '')} onClick={() => open(l.id)} aria-current={state.active === l.id ? 'page' : undefined}>
              {completion(state.records[l.id]) === l.exercises.length + 1 ? <Check/> : <FileText/>}<span>{l.name}</span>
            </button>)}</div>}
        </div>;
      })}</nav>
      <div className="course-progress"><div><GraduationCap size={19}/><strong>Прогресс курса</strong><b>{percent}%</b></div>
        <progress aria-label="Прогресс курса" value={percent} max="100"/><small>Пройдено уроков: {completed} из {lessons.length}</small></div>
    </aside>
  </>;
}

function Hero({ doc }) {
  const isLesson = doc.kind === 'lesson';
  const label = isLesson ? 'Модуль ' + pad(doc.moduleIndex+1) + '   /   Урок ' + pad(doc.index+1) :
    doc.kind === 'module' ? 'Модуль ' + pad(course.modules.indexOf(course.modules.find(m => m.key === doc.key)) + 1) : 'Учебный курс';
  return <section className="hero"><div className="hero-copy"><span className="hero-kicker"><i/>{label}</span>
    <h1>{doc.name}</h1>
    <div className="hero-meta">{isLesson ? <><BookOpenText/>Теория <i/> <ListTree/>{doc.exercises.length} задания</> :
      <><Layers3/>{doc.kind === 'course' ? '3 модуля · 15 уроков' : doc.lessons.length + ' уроков'}</>}</div></div>
    <div className="hero-art" aria-hidden="true"><div className="orbit"/><div className="tile shadow2"/><div className="tile shadow1"/><div className="tile front"><CodeXml/></div><i className="spark a">✦</i><i className="spark b">✦</i></div>
  </section>;
}

function Overview({ doc, open, records }) {
  const isCourse = doc.kind === 'course';
  const rows = isCourse ? course.modules : lessons.filter(l => l.module.key === doc.key);
  return <ScrollPane id={doc.key} label="Содержание" extra="overview"><div className="paper">
    <div className="panel-label"><Layers3 size={17}/>{isCourse ? 'Программа курса' : 'Уроки модуля'}</div>
    {rows.map((row,i) => <button className="overview-row" key={row.key} onClick={() => open(isCourse ? row.key : row.id)}>
      <span className="row-number">{pad(i+1)}</span><span><strong>{row.name}</strong><small>{isCourse ? row.lessons.length + ' уроков' : row.description}</small></span>
      {!isCourse && completion(records[row.id]) === row.exercises.length + 1 ? <Check/> : <ChevronRight/>}
    </button>)}</div></ScrollPane>;
}

function App() {
  const [account,setAccount] = useState(location.hash === "#account");
  useEffect(() => {
    const sync = () => setAccount(location.hash === "#account");
    window.addEventListener("hashchange",sync);
    return () => window.removeEventListener("hashchange",sync);
  }, []);
  const [state, set] = useState(restore);
  const [menu, setMenu] = useState(false);
  const [mobilePanel, setMobilePanel] = useState('theory');
  const active = state.active;
  const doc = documents.get(active);
  useEffect(() => { persist(state); }, [state]);
  useEffect(() => {
    document.title = (doc?.name ?? 'Курс') + ' · Свой стек';
    document.querySelector('.tab.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }, [active, doc]);
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') setMenu(false); }
    window.addEventListener('keydown',onKey);
    return () => window.removeEventListener('keydown',onKey);
  }, []);
  function open(id) {
    const item = documents.get(id);
    const moduleKey = item.kind === 'lesson' ? item.module.key : item.kind === 'module' ? id : null;
    set(s => ({ ...s, active:id, tabs: s.tabs.includes(id) ? s.tabs : [...s.tabs, id],
      expanded: moduleKey && !s.expanded.includes(moduleKey) ? [...s.expanded,moduleKey] : s.expanded }));
    setMenu(false);
  }
  function close(id) {
    set(s => {
      const tabs = s.tabs.filter(tab => tab !== id);
      return {...s,tabs,active: id === s.active ? tabs[Math.min(s.tabs.indexOf(id),tabs.length-1)] : s.active};
    });
  }
  function toggle(key) {
    set(s => ({...s, expanded:s.expanded.includes(key) ? s.expanded.filter(x=>x!==key) : [...s.expanded,key]}));
  }
  function update(patch) {
    set(s => ({...s, records:{...s.records,[active]:{...s.records[active],...patch}}}));
  }
  if (account) return <Account back={() => { location.hash = ""; }}/>;
  return <div className="app">
    <header className="topbar"><button className="mobile" onClick={() => setMenu(true)} aria-label="Открыть содержание"><Menu/></button>
      <div className="brand"><img src="/brand/web-trophy.svg" width="44" height="40" alt="" /><img src="/brand/wordmark.svg" width="137" height="30" alt="Свой стек" /></div>
      <span className="header-rule"/><span className="workspace-label">Учебное пространство</span>
      <button className="local" onClick={() => { location.hash = "account"; }}>Личный кабинет</button>
    </header>
    <div className="workspace"><Sidebar state={state} open={open} toggle={toggle} visible={menu} dismiss={() => setMenu(false)}/>
      <main><nav className="tabs" aria-label="Открытые вкладки">{state.tabs.map(id => {
        const tab = documents.get(id), Icon = docIcon[tab.kind];
        return <div key={id} className={'tab ' + (id === active ? 'active' : '')}><button aria-current={id === active ? 'page' : undefined} onClick={() => open(id)}><Icon size={15}/>{tab.name}</button>
          <button className="tab-close" onClick={() => close(id)} aria-label={'Закрыть вкладку ' + tab.name}><X size={13}/></button></div>;
      })}</nav>
      {doc ? <div className="desk">
        <div className="toolbar"><div className="crumb"><BookMarked size={15}/><button onClick={() => open('course')}>Курс HTML</button>
          {doc.kind !== 'course' && <><ChevronRight size={13}/><button onClick={() => open(doc.module?.key ?? active)}>Модуль {pad(course.modules.findIndex(m=>m.key === (doc.module?.key ?? active))+1)}</button></>}
        </div>
        {doc.kind === 'lesson' && <button className="layout-button" aria-pressed={state.split} onClick={() => set(s=>({...s,split:!s.split}))}>{state.split ? <Columns2/> : <PanelTop/>}{state.split ? 'Две панели' : 'Одна панель'}</button>}</div>
        <Hero doc={doc}/>
        {doc.kind === 'lesson' ? <div className={'lesson-body mobile-' + mobilePanel} key={active}>
          {state.split && <div className="mobile-switch"><button aria-pressed={mobilePanel === 'theory'} onClick={()=>setMobilePanel('theory')}>Теория</button><button aria-pressed={mobilePanel === 'practice'} onClick={()=>setMobilePanel('practice')}>Практика</button></div>}
          <Lesson lesson={doc} record={state.records[active] ?? {}} update={update} split={state.split}/>
        </div> : <Overview key={active} doc={doc} open={open} records={state.records}/>}
      </div> : <div className="empty"><BookOpen/><h1>Открыть курс</h1><button className="primary" onClick={()=>open('course')}>Основы HTML</button></div>}
      </main></div></div>;
}

createRoot(document.getElementById('root')).render(<App/>);
