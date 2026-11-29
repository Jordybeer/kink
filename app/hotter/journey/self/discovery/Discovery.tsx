"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "@phosphor-icons/react";
import { STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from "@/lib/statusLabels";
import { useJourney } from "../../JourneyProvider";
import { activePath, back, choose, finishWords, initial, jump, node, recordAnswer, saveWords, skip, toggleFlag, topics, type State, type Node } from "./model";
import "./discovery.css";

function Emphasis({ question }: { question: Node }) {
  const part = question.emphasis;
  const index = part ? question.title.indexOf(part) : -1;
  if (index < 0) return question.title;
  return <>{question.title.slice(0,index)}<span className="discovery-emphasis">{part}</span>{question.title.slice(index+part.length)}</>;
}

function Writer({ prompt, saved, onSave, onCancel, onDraft, action, compact }: { prompt: string; saved: string; onSave: (value: string) => void; onCancel: () => void; onDraft: (value:string)=>void; action: string; compact:boolean }) {
  const [draft,setDraft] = useState(saved);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  return <form className="discovery-writer" onSubmit={event => {event.preventDefault();onSave(draft);}} onKeyDown={event => {if(event.key==="Escape"&&!event.nativeEvent.isComposing){event.preventDefault();onCancel();}}}>
    <label className={compact?"discovery-sr-only":undefined} htmlFor="discovery-note">{prompt}</label>
    <textarea id="discovery-note" ref={input} rows={4} value={draft} onChange={event=>{setDraft(event.target.value);onDraft(event.target.value);}} />
    <div className="discovery-actions"><button type="button" onClick={onCancel}>Annuleer</button><button type="submit">{action}</button></div>
  </form>;
}

export default function Discovery() {
  const { theme } = useJourney();
  const [state,setState] = useState<State>(initial);
  const [pending,setPending] = useState<string|null>(null);
  const [writing,setWriting] = useState(false);
  const [drafts,setDrafts] = useState<Record<string,string>>({});
  const pressedStep = useRef<string|null>(null);
  const timer = useRef<number|null>(null);
  const active = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const lastPointer = useRef<{ step:string; value:string; at:number }|null>(null);
  const current = state.current;
  const question = node(current);
  const completed = topics.filter(t=>state.answers[t.id+":status"]).length;
  function cancelPending() { if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;active.current=false;setPending(null); }
  function navigate(fn:(s:State)=>State) { cancelPending();setWriting(false);setState(fn); }
  useEffect(() => {
    function hide() { if(document.hidden){if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;active.current=false;setPending(null);setWriting(false);pressedStep.current=null;} }
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);if(timer.current!==null)window.clearTimeout(timer.current);};
  },[]);
  useEffect(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:"nearest",behavior:"instant"});},[current]);
  function answer(value:string,event:MouseEvent<HTMLButtonElement>) {
    if(active.current)return;
    const now=performance.now();
    const previous=lastPointer.current;
    if(event.detail>0&&(pressedStep.current!==current||(previous&&previous.step!==current&&previous.value===value&&now-previous.at<360)))return;
    if(event.detail>0)lastPointer.current={step:current,value,at:now};
    active.current=true;
    setPending(value);
    const id=current;
    // The preference is authoritative immediately; interruption only cancels progression.
    setState(s=>recordAnswer(s,id,value));
    timer.current=window.setTimeout(()=>{timer.current=null;active.current=false;setPending(null);setState(s=>choose(s,id,value));},180);
  }
  function closeWriter(){setWriting(false);requestAnimationFrame(()=>origin.current?.focus({preventScroll:true}));}
  const selected=state.answers[current];
  const depth=question&&question.kind!=="status";
  return <section className="discovery" data-discovery-theme={theme} data-discovery-step={current}>
    <div className="discovery-inner">
      <header className="discovery-top">
        <button type="button" onClick={()=>navigate(back)} disabled={back(state)===state}><ArrowLeft size={16} aria-hidden="true"/> Vorige</button>
        <span className="discovery-progress" aria-label={completed+" van 3 onderwerpen beantwoord"}>{completed} / 3</span>
        <button type="button" onClick={()=>navigate(s=>jump(s,"overview"))}>Overzicht</button>
      </header>
      {question && !writing && <div className="discovery-pace" role="group" aria-label="Tempo"><button type="button" aria-pressed={state.guided} onClick={()=>setState(s=>({...s,guided:true}))}>Ontdekken</button><button type="button" aria-pressed={!state.guided} onClick={()=>{if(depth)navigate(s=>skip({...s,guided:false}));else setState(s=>({...s,guided:false}));}}>Snel invullen</button></div>}
      {question ? <>
        <div className="discovery-prompt" data-depth={depth}>
          <div className="discovery-kicker"><span>{question.label}</span>{depth&&<span>Verdieping · optioneel</span>}</div>
          <h1 ref={heading} tabIndex={-1} key={current}><Emphasis question={question}/></h1>
          <p>{question.hint}</p>
        </div>
        {writing ?
          <Writer key={current} prompt={question.kind==="words"?question.title:selected==="maybe"?"Waar hangt dat voor jou van af?":"Wat wil je hierover kwijt?"} saved={drafts[current]??state.notes[current]??""} compact={question.kind==="words"} onDraft={value=>{setDrafts(prev=>({...prev,[current]:value}));}} action={question.kind==="words"?"Bewaar en verder":"Bewaar"} onCancel={()=>{setDrafts(prev=>{const next={...prev};delete next[current];return next;});closeWriter();}} onSave={value=>{setDrafts(prev=>{const next={...prev};delete next[current];return next;});if(question.kind==="words")navigate(s=>finishWords(s,current,value));else {setState(s=>saveWords(s,current,value));closeWriter();}}}/>
        : <>
          {question.kind!=="words"&&<div className="discovery-answers" role="group" aria-label={question.kind==="status"?"Voorkeur kiezen":"Antwoord kiezen"}>
            {question.kind==="status"?STATUS_ORDER.map(value=><button type="button" key={current+":"+value} className="discovery-answer" data-status={value} aria-pressed={(pending??selected)===value} aria-disabled={pending!==null} onPointerDown={()=>{pressedStep.current=current;}} onPointerCancel={()=>{pressedStep.current=null;}} onKeyDown={event=>{if(event.repeat&&(event.key==="Enter"||event.key===" "))event.preventDefault();}} onClick={event=>answer(value,event)}><span className="discovery-mark" aria-hidden="true">{(pending??selected)===value?<Check size={15} weight="bold" aria-hidden="true"/>:null}</span><span className="discovery-answertext"><strong>{STATUS_LABEL[value]}</strong><small>{STATUS_HINT[value]}</small></span></button>):question.options.map(([value,label])=><button type="button" key={current+":"+value} className="discovery-answer" aria-pressed={(pending??selected)===value} aria-disabled={pending!==null} onPointerDown={()=>{pressedStep.current=current;}} onPointerCancel={()=>{pressedStep.current=null;}} onKeyDown={event=>{if(event.repeat&&(event.key==="Enter"||event.key===" "))event.preventDefault();}} onClick={event=>answer(value,event)}><span className="discovery-mark" aria-hidden="true">{(pending??selected)===value?<Check size={15} weight="bold" aria-hidden="true"/>:null}</span><span className="discovery-answertext"><strong>{label}</strong></span></button>)}
          </div>}
          <div className="discovery-actions">
            <button type="button" ref={origin} onClick={()=>{cancelPending();setWriting(true);}}>{state.notes[current]||drafts[current]?"Mijn woorden bekijken":"In mijn woorden"}</button>
            {selected&&!pending&&question.kind!=="words"&&<button type="button" onClick={()=>navigate(s=>choose(s,current,selected))}>Verder</button>}
            <button type="button" onClick={()=>navigate(skip)}>{depth||selected?"Ander onderwerp":"Later"}</button>
          </div>
        </>}
        {!writing&&question.kind!=="words"&&<details className="discovery-context" key={current}><summary>Context en instellingen</summary>
          <p>Deze context verandert je antwoord niet. Je kiest zelf of je wilt verdiepen.</p>
          <div className="discovery-flags">{["Privé","Nieuwsgierig","Eerst vragen","Eerste keer"].map(flag=><button type="button" key={flag} aria-pressed={(state.flags[question.topic]??[]).includes(flag)} onClick={()=>setState(s=>toggleFlag(s,question.topic,flag))}>{flag}</button>)}</div>

        </details>}
      </>: <div className="discovery-overview">
        <div className="discovery-kicker">Jouw perspectief · proef</div>
        <h1 ref={heading} tabIndex={-1}>Wat je hebt aangegeven.</h1>
        <p>Dit is jouw huidige perspectief. Een antwoord is geen toestemming. Privéwoorden worden hier niet onthuld.</p>
        {topics.map(topic=>{const root=topic.id+":status";const status=STATUS_ORDER.find(value=>value===state.answers[root]);return <div className="discovery-summary" key={topic.id}><button type="button" onClick={()=>navigate(s=>jump(s,root))}><strong>{topic.label}</strong><span>{status?STATUS_LABEL[status]:"Open"} <ArrowRight size={16} aria-hidden="true"/></span></button>{activePath(state,topic.id).slice(1).map(id=>{const n=node(id);const value=n?.options.find(o=>o[0]===state.answers[id])?.[1];return value?<p key={id}>{value}</p>:null;})}{(state.flags[topic.id]??[]).length>0&&<p>{state.flags[topic.id].join(" · ")}</p>}</div>;})}
        <div className="discovery-actions"><button type="button" onClick={()=>{setDrafts({});navigate(()=>initial());}}>Opnieuw beginnen</button><Link href="/hotter/journey/self/conversation">Vergelijk met Botanical</Link></div>
      </div>}
      <footer className="discovery-foot"><span>Fictieve proef · geen profielopslag</span><Link href="/hotter/journey/self/conversation">Vorige ontwerpversie</Link></footer>
    </div>
  </section>;
}
