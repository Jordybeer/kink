"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from "@/lib/statusLabels";
import { useJourney } from "../../JourneyProvider";
import { activePath, back, choose, finishWords, initial, jump, node, saveWords, skip, toggleFlag, topics, type State, type Node } from "./model";
import "./discovery.css";

function Emphasis({ question }: { question: Node }) {
  const part = question.emphasis;
  const index = part ? question.title.indexOf(part) : -1;
  if (index < 0) return question.title;
  return <>{question.title.slice(0,index)}<span className="discovery-emphasis">{part}</span>{question.title.slice(index+part.length)}</>;
}

function Writer({ prompt, saved, onSave, onCancel, action }: { prompt: string; saved: string; onSave: (value: string) => void; onCancel: () => void; action: string }) {
  const [draft,setDraft] = useState(saved);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  return <form className="discovery-writer" onSubmit={event => {event.preventDefault();onSave(draft);}} onKeyDown={event => {if(event.key==="Escape"&&!event.nativeEvent.isComposing){event.preventDefault();onCancel();}}}>
    <label htmlFor="discovery-note">{prompt}</label>
    <textarea id="discovery-note" ref={input} rows={4} value={draft} onChange={event=>setDraft(event.target.value)} />
    <div className="discovery-actions"><button type="button" onClick={onCancel}>Annuleer</button><button type="submit">{action}</button></div>
  </form>;
}

export default function Discovery() {
  const { theme } = useJourney();
  const [state,setState] = useState<State>(initial);
  const [pending,setPending] = useState<string|null>(null);
  const [writing,setWriting] = useState(false);
  const [concealed,setConcealed] = useState(false);
  const timer = useRef<number|null>(null);
  const active = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const lastPointer = useRef(0);
  const current = state.current;
  const question = node(current);
  const completed = topics.filter(t=>state.answers[t.id+":status"]).length;
  function cancelPending() { if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;active.current=false;setPending(null); }
  function navigate(fn:(s:State)=>State) { cancelPending();setWriting(false);setConcealed(false);setState(fn); }
  useEffect(() => {
    function hide() { if(document.hidden){if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;active.current=false;setPending(null);setWriting(false);setConcealed(true);} }
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);if(timer.current!==null)window.clearTimeout(timer.current);};
  },[]);
  useEffect(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:"nearest",behavior:"instant"});},[current]);
  function answer(value:string,event:MouseEvent<HTMLButtonElement>) {
    if(active.current)return;
    const now=performance.now();
    if(event.detail>0&&now-lastPointer.current<360)return;
    if(event.detail>0)lastPointer.current=now;
    active.current=true;
    setPending(value);
    const id=current;
    // A pending selection is reversible until the short handoff completes.
    timer.current=window.setTimeout(()=>{timer.current=null;active.current=false;setPending(null);setState(s=>choose(s,id,value));},180);
  }
  function closeWriter(){setWriting(false);requestAnimationFrame(()=>origin.current?.focus({preventScroll:true}));}
  const selected=state.answers[current];
  const depth=question&&question.kind!=="status";
  return <section className="discovery" data-discovery-theme={theme} data-discovery-step={current}>
    <div className="discovery-inner">
      <header className="discovery-top">
        <button type="button" onClick={()=>navigate(back)} disabled={!state.history.length}>‹ Vorige</button>
        <span className="discovery-progress" aria-label={completed+" van 3 onderwerpen beantwoord"}>{completed} / 3</span>
        <button type="button" onClick={()=>navigate(s=>jump(s,"overview"))}>Overzicht</button>
      </header>
      {question ? <>
        <div className="discovery-prompt" data-depth={depth}>
          <div className="discovery-kicker"><span>{question.label}</span>{depth&&<span>Verdieping · optioneel</span>}</div>
          <h1 ref={heading} tabIndex={-1} key={current}><Emphasis question={question}/></h1>
          <p>{question.hint}</p>
        </div>
        {concealed ? <div className="discovery-concealed"><p>Je eigen woorden zijn verborgen.</p><button type="button" onClick={()=>setConcealed(false)}>Verder</button></div> : writing || question.kind==="words" ?
          <Writer key={current} prompt={question.kind==="words"?question.title:selected==="maybe"?"Waar hangt dat voor jou van af?":"Wat wil je hierover kwijt?"} saved={state.notes[current]??""} action={question.kind==="words"?"Bewaar en verder":"Bewaar"} onCancel={()=>question.kind==="words"?navigate(skip):closeWriter()} onSave={value=>question.kind==="words"?navigate(s=>finishWords(s,current,value)):(setState(s=>saveWords(s,current,value)),closeWriter())}/>
        : <>
          <div className="discovery-answers" role="group" aria-label={question.kind==="status"?"Voorkeur kiezen":"Antwoord kiezen"}>
            {question.kind==="status"?STATUS_ORDER.map(value=><button type="button" key={value} className="discovery-answer" data-status={value} aria-pressed={(pending??selected)===value} aria-disabled={pending!==null} onClick={event=>answer(value,event)}><span className="discovery-mark" aria-hidden="true">{(pending??selected)===value?"✓":""}</span><span className="discovery-answertext"><strong>{STATUS_LABEL[value]}</strong><small>{STATUS_HINT[value]}</small></span></button>):question.options.map(([value,label])=><button type="button" key={value} className="discovery-answer" aria-pressed={(pending??selected)===value} aria-disabled={pending!==null} onClick={event=>answer(value,event)}><span className="discovery-mark" aria-hidden="true">{(pending??selected)===value?"✓":""}</span><span className="discovery-answertext"><strong>{label}</strong></span></button>)}
          </div>
          <div className="discovery-actions">
            <button type="button" ref={origin} onClick={()=>{cancelPending();setWriting(true);}}>{state.notes[current]?"Mijn woorden bekijken":"In mijn woorden"}</button>
            <button type="button" onClick={()=>navigate(skip)}>{depth?"Ander onderwerp":"Later"}</button>
          </div>
        </>}
        {!writing&&question.kind!=="words"&&!concealed&&<details className="discovery-context" key={current}><summary>Context en instellingen</summary>
          <p>Deze context verandert je antwoord niet.</p>
          <div className="discovery-flags">{["Privé","Nieuwsgierig","Eerst vragen","Eerste keer"].map(flag=><button type="button" key={flag} aria-pressed={(state.flags[question.topic]??[]).includes(flag)} onClick={()=>setState(s=>toggleFlag(s,question.topic,flag))}>{flag}</button>)}</div>
          <label className="discovery-mode"><input type="checkbox" checked={state.guided} onChange={event=>{const guided=event.target.checked;setState(s=>({...s,guided}));}}/> Relevante verdieping tonen na mijn antwoord</label>
        </details>}
      </>: <div className="discovery-overview">
        <div className="discovery-kicker">Jouw perspectief · proef</div>
        <h1 ref={heading} tabIndex={-1}>Wat je hebt aangegeven.</h1>
        <p>Dit is jouw huidige perspectief. Een antwoord is geen toestemming. Privéwoorden worden hier niet onthuld.</p>
        {topics.map(topic=>{const root=topic.id+":status";const status=STATUS_ORDER.find(value=>value===state.answers[root]);return <div className="discovery-summary" key={topic.id}><button type="button" onClick={()=>navigate(s=>jump(s,root))}><strong>{topic.label}</strong><span>{status?STATUS_LABEL[status]:"Open"} ›</span></button>{activePath(state,topic.id).slice(1).map(id=>{const n=node(id);const value=n?.options.find(o=>o[0]===state.answers[id])?.[1];return value?<p key={id}>{value}</p>:null;})}{(state.flags[topic.id]??[]).length>0&&<p>{state.flags[topic.id].join(" · ")}</p>}</div>;})}
        <div className="discovery-actions"><button type="button" onClick={()=>navigate(()=>initial())}>Opnieuw beginnen</button><Link href="/hotter/journey/self/conversation">Vergelijk met Botanical</Link></div>
      </div>}
      <footer className="discovery-foot"><span>Fictieve proef · geen profielopslag</span><Link href="/hotter/journey/self/conversation">Vorige ontwerpversie</Link></footer>
    </div>
  </section>;
}
