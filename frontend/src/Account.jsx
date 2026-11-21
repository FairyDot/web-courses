import React, { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { api } from './api.js';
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

export function LiveLesson({lesson, mark}) {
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

