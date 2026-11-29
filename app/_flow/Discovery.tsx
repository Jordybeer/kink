"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ArrowCounterClockwise, ArrowRight, CaretDown, Check, EyeSlash, PencilSimple, ShieldCheck, Star, NumberCircleOne, Info } from "@phosphor-icons/react";
import { STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from "@/lib/statusLabels";
import Sheet from "@/components/Sheet";
import { useReducedMotionPreference } from "@/lib/motion";
import { activePath, back, BRIDGE_COPY, bridgeText, choose, depthTarget, enterDepth, finishWords, initial, jump, node, recordAnswer, saveWords, skip, toggleFlag, topics, visibleOffer, type State, type Node } from "./model";
import "./discovery.css";
import "./motion.css";

function Emphasis({ question }: { question: Node }) {
  const part = question.emphasis;
  const index = part ? question.title.indexOf(part) : -1;
  if (index < 0) return question.title;
  return <>{question.title.slice(0,index)}<span className="discovery-emphasis">{part}</span>{question.title.slice(index+part.length)}</>;
}

// Reserve the largest authored root question at the real text width.
// Never copy a personal answer, note or previous private screen into it.
function RootReadingReserve() {
  return <div className="discovery-reading-reserve" aria-hidden="true">
    {topics.map(topic=>{
      const bridge=topic.id==="titles"?BRIDGE_COPY.titles:topic.id==="care"?BRIDGE_COPY.care:"";
      return <div className="discovery-reading-sample" key={topic.id}>
        <div className="discovery-title">{topic.title}</div>
        <p>{topic.hint}{bridge&&<> {bridge}</>}</p>
      </div>;
    })}
  </div>;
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

export default function Discovery({theme,paused=false}: {theme:"light"|"dark";paused?:boolean}) {
  const [state,setState] = useState<State>(initial);
  const [pending,setPending] = useState<string|null>(null);
  const [returning,setReturning] = useState(false);
  const reducedMotion=useReducedMotionPreference();
  const [writing,setWriting] = useState(false);
  const [contextOpen,setContextOpen] = useState(false);
  const [infoOpen,setInfoOpen] = useState(false);
  const top = useRef<HTMLDivElement>(null);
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
  function navigate(fn:(s:State)=>State, reverse=false) { cancelPending();setReturning(reverse);setWriting(false);setContextOpen(false);setInfoOpen(false);setState(fn); }
  useEffect(() => {
    function hide() { if(document.hidden){setContextOpen(false);setInfoOpen(false);if(timer.current!==null)window.clearTimeout(timer.current);timer.current=null;active.current=false;setPending(null);setWriting(false);pressedStep.current=null;} }
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);if(timer.current!==null)window.clearTimeout(timer.current);};
  },[]);
  useEffect(()=>{
    if(!paused)return;
    if(timer.current!==null)window.clearTimeout(timer.current);
    timer.current=null;active.current=false;pressedStep.current=null;
    setPending(null);setWriting(false);setContextOpen(false);setInfoOpen(false);
  },[paused]);
  useEffect(()=>{
    // Scroll to the start of the actual page, not to the heading's position
    // behind sticky navigation. Manual scrolling remains native.
    const element=top.current;
    if(element){
      const header=document.querySelector('[data-top-nav-variant="content"]')?.closest("header");
      const inset=header?.getBoundingClientRect().height??0;
      const y=element.getBoundingClientRect().top+window.scrollY-inset;
      if(Math.abs(y-window.scrollY)>2)window.scrollTo({top:Math.max(0,y),behavior:"instant"});
    }
    heading.current?.focus({preventScroll:true});
  },[current]);
  function answer(value:string,event:MouseEvent<HTMLButtonElement>) {
    if(active.current||paused)return;
    const now=performance.now();
    const previous=lastPointer.current;
    if(event.detail>0&&(pressedStep.current!==current||(previous&&previous.step!==current&&previous.value===value&&now-previous.at<360)))return;
    if(event.detail>0)lastPointer.current={step:current,value,at:now};
    active.current=true;
    setPending(value);
    const id=current;
    setReturning(false);
    // The preference is authoritative immediately; interruption only cancels progression.
    setState(s=>recordAnswer(s,id,value));
    timer.current=window.setTimeout(()=>{timer.current=null;active.current=false;setPending(null);setContextOpen(false);setInfoOpen(false);setState(s=>choose(s,id,value));},reducedMotion?0:200);
  }
  function closeWriter(){setWriting(false);requestAnimationFrame(()=>origin.current?.focus({preventScroll:true}));}
  const selected=state.answers[current];
  const canGoBack=back(state)!==state;
  const topicFlags=question?(state.flags[question.topic]??[]):[];
  const depth=question&&question.kind!=="status";
  const offer=visibleOffer(state);
  const bridge=bridgeText(state);
  const offerTopic=topics.find(t=>t.id===offer);
  return <section className="discovery" data-discovery-theme={theme} data-discovery-step={current} data-topic={question?.topic??"overview"} data-motion-phase={pending!==null?"acknowledge":"read"}>
    <div className="discovery-inner" ref={top} data-relation={returning?"return":depth?"depth":bridge?"related":"new"}>
      <header className="discovery-top">
        <div className="discovery-progress" role="status" aria-live="polite">
          <span>{completed} van {topics.length} onderwerpen</span>
          <div className="discovery-progress-track" aria-hidden="true">{topics.map(topic=><span key={topic.id} data-complete={Boolean(state.answers[topic.id+":status"])} data-current={question?.topic===topic.id}/>)}</div>
        </div>
        {question&&<button type="button" className="discovery-overview-link" onClick={()=>navigate(s=>jump(s,"overview"))}>Overzicht <ArrowRight size={14} aria-hidden="true"/></button>}
      </header>
      {question ? <>
        <div className="discovery-prompt" data-writing={writing} data-depth={depth} data-topic={question.topic}>
          <div className="discovery-kicker"><span className="discovery-topic"><span aria-hidden="true"/><span className="discovery-topic-label" key={question.topic}>{question.label}</span></span><div className="discovery-kicker-end">{depth&&<span>Verdieping</span>}{!writing&&<button type="button" className="discovery-info" aria-label="Betekenis en veiligheid" onClick={()=>{cancelPending();setInfoOpen(true);}}><Info size={18} aria-hidden="true"/></button>}</div></div>
          <div className="discovery-reading-slot" data-root-reading={question.kind==="status"&&!writing}>
            {question.kind==="status"&&!writing&&<RootReadingReserve/>}
            <div className="discovery-reading-copy" key={current}>
              <h1 className="discovery-title" ref={heading} tabIndex={-1}><Emphasis question={question}/></h1>
              <p>{question.hint}{bridge&&<> {bridge}</>}</p>
            </div>
          </div>
        </div>
        {writing ?
          <Writer key={current} prompt={question.kind==="words"?question.title:selected==="maybe"?"Waar hangt dat voor jou van af?":"Wat wil je hierover kwijt?"} saved={drafts[current]??state.notes[current]??""} compact={question.kind==="words"} onDraft={value=>{setDrafts(prev=>({...prev,[current]:value}));}} action={question.kind==="words"?"Bewaar en verder":"Bewaar"} onCancel={()=>{setDrafts(prev=>{const next={...prev};delete next[current];return next;});closeWriter();}} onSave={value=>{setDrafts(prev=>{const next={...prev};delete next[current];return next;});if(question.kind==="words")navigate(s=>finishWords(s,current,value));else {setState(s=>saveWords(s,current,value));closeWriter();}}}/>
        : <>
          {question.kind!=="words"&&<div className="discovery-answers" role="group" aria-label={question.kind==="status"?"Voorkeur kiezen":"Antwoord kiezen"}>
            {question.kind==="status"?STATUS_ORDER.map(value=><button type="button" key={"status:"+value} className="discovery-answer" data-status={value} data-acknowledging={pending===value} aria-pressed={(pending??selected)===value} aria-disabled={pending!==null} onPointerDown={()=>{pressedStep.current=current;}} onPointerCancel={()=>{pressedStep.current=null;}} onKeyDown={event=>{if(event.repeat&&(event.key==="Enter"||event.key===" "))event.preventDefault();}} onClick={event=>answer(value,event)}><span className="discovery-mark" aria-hidden="true"><span className="discovery-dot"/><Check size={13} weight="bold" aria-hidden="true"/></span><span className="discovery-answertext"><strong>{STATUS_LABEL[value]}</strong><small>{STATUS_HINT[value]}</small></span></button>):question.options.map(([value,label])=><button type="button" key={current+":"+value} className="discovery-answer" data-acknowledging={pending===value} aria-pressed={(pending??selected)===value} aria-disabled={pending!==null} onPointerDown={()=>{pressedStep.current=current;}} onPointerCancel={()=>{pressedStep.current=null;}} onKeyDown={event=>{if(event.repeat&&(event.key==="Enter"||event.key===" "))event.preventDefault();}} onClick={event=>answer(value,event)}><span className="discovery-mark" aria-hidden="true"><span className="discovery-dot"/><Check size={13} weight="bold" aria-hidden="true"/></span><span className="discovery-answertext"><strong>{label}</strong></span></button>)}
          </div>}
          <div className="discovery-tools">
            <button type="button" ref={origin} onClick={()=>{cancelPending();setWriting(true);}}><PencilSimple size={17} aria-hidden="true"/>{state.notes[current]||drafts[current]?"Mijn woorden":"In mijn woorden"}</button>
            {question.kind!=="words"&&<button type="button" aria-expanded={contextOpen} onClick={()=>{cancelPending();setContextOpen(v=>!v);}}><CaretDown className="discovery-context-caret" size={15} aria-hidden="true"/> Context{topicFlags.length>0&&<span className="discovery-count">{topicFlags.length}</span>}</button>}
          </div>
          {contextOpen&&question.kind!=="words"&&<div className="discovery-context">
            <p>Voeg toe wat bij dit onderwerp past. Je voorkeur verandert niet.</p>
            <div className="discovery-flags">{[
              {label:"Privé",icon:EyeSlash},{label:"Nieuwsgierig",icon:Star},{label:"Eerst vragen",icon:ShieldCheck},{label:"Eerste keer",icon:NumberCircleOne}
            ].map(({label,icon:Icon})=><button type="button" key={label} aria-pressed={topicFlags.includes(label)} onClick={()=>setState(s=>toggleFlag(s,question.topic,label))}><Icon size={18} aria-hidden="true"/><span>{label}</span><Check className="discovery-flag-check" size={14} aria-hidden="true"/></button>)}</div>
          </div>}
          {offerTopic&&!pending&&<button type="button" className="discovery-invitation" onClick={()=>navigate(s=>enterDepth(s,offerTopic.id))}><span><small>Optioneel verder over</small><strong>{offerTopic.label}</strong></span><ArrowRight size={17} aria-hidden="true"/></button>}
          {question.kind==="status"&&selected&&!pending&&depthTarget(state,question.topic)&&<button type="button" className="discovery-invitation" onClick={()=>navigate(s=>enterDepth(s,question.topic))}><span><small>Verder over dit onderwerp</small><strong>{question.label}</strong></span><ArrowRight size={17} aria-hidden="true"/></button>}
          <div className="discovery-actions discovery-navigation">
            <button type="button" disabled={!canGoBack} onClick={()=>navigate(back,true)}><ArrowCounterClockwise size={16} aria-hidden="true"/> Vorige vraag</button>
            {selected&&!pending&&question.kind!=="words"&&<button type="button" onClick={()=>navigate(s=>choose(s,current,selected))}>Verder <ArrowRight size={14} aria-hidden="true"/></button>}
            <button type="button" onClick={()=>navigate(skip)}>{depth||selected?"Ander onderwerp":"Later"} <ArrowRight size={14} aria-hidden="true"/></button>
          </div>
        </>}
      </>: <div className="discovery-overview">
        <h1 ref={heading} tabIndex={-1}>Jouw perspectief</h1>
        <p>Dit heb je zelf aangegeven. Je kunt je antwoorden opnieuw bekijken of verder verkennen.</p>
        <p className="discovery-overview-trust">Een voorkeur is geen toestemming. Privéantwoorden en eigen woorden blijven verborgen.</p>
        {topics.map(topic=>{const root=topic.id+":status";const status=STATUS_ORDER.find(value=>value===state.answers[root]);const privateTopic=(state.flags[topic.id]??[]).includes("Privé");return <div className="discovery-summary" key={topic.id}><button type="button" onClick={()=>navigate(s=>jump(s,root),true)}><strong>{topic.label}</strong><span className="discovery-summary-status" data-status={privateTopic?"open":status??"open"}>{status&&!privateTopic&&<span className="discovery-dot" aria-hidden="true"/>}{privateTopic?"Privéantwoord":status?STATUS_LABEL[status]:"Open"} <ArrowRight size={15} aria-hidden="true"/></span></button>{!privateTopic&&<div className="discovery-summary-details">{activePath(state,topic.id).slice(1).map(id=>{const n=node(id);const value=n?.options.find(o=>o[0]===state.answers[id])?.[1];return value?<div className="discovery-summary-detail" key={id}><span>{n?.title}</span><p>{value}</p></div>:null;})}{(state.flags[topic.id]??[]).length>0&&<p className="discovery-summary-flags">{state.flags[topic.id].join(" · ")}</p>}</div>}{!privateTopic&&depthTarget(state,topic.id)&&<button type="button" className="discovery-depth-link" onClick={()=>navigate(s=>enterDepth(s,topic.id))}>Verder verkennen <ArrowRight size={14} aria-hidden="true"/></button>}</div>;})}
        <div className="discovery-actions"><button type="button" onClick={()=>{setDrafts({});navigate(()=>initial());}}>Opnieuw beginnen</button><button type="button" disabled={!canGoBack} onClick={()=>navigate(back,true)}>Vorige vraag</button></div>
      </div>}
      <footer className="discovery-foot">Fictieve proef · geen profielopslag</footer>
      <Sheet open={infoOpen} onClose={()=>setInfoOpen(false)} title="Betekenis en veiligheid" variant="surface" contentSized scrollable previewTheme={theme}>
        <div className="space-y-3 pb-4 text-sm" style={{color:"var(--text2)"}}>
          <p>Een voorkeur is geen toestemming. Bespreek grenzen en afspraken vooraf; toestemming kan altijd worden ingetrokken.</p>
          <p>{question?.topic==="cuffs"?"Gebruik manchetten alleen na wederzijdse afstemming. Stop bij ongemak of gevoelloosheid en zorg dat ze direct losgemaakt kunnen worden.":question?.topic==="titles"?"Een aanspreektitel is een aparte afspraak die ieder kan weigeren of wijzigen.":question?.topic==="lead"?"Een afgesproken dynamiek geeft niemand automatisch toestemming. Beide personen kunnen een afspraak herzien of stoppen.":"Stem nazorg af op wat ieder op dat moment nodig heeft. Nabijheid is geen verplichting."}</p>
          <dl className="space-y-2">{STATUS_ORDER.map(status=><div key={status}><dt className="font-semibold" style={{color:"var(--text)"}}>{STATUS_LABEL[status]}</dt><dd>{STATUS_HINT[status]}</dd></div>)}</dl>
        </div>
      </Sheet>
    </div>
  </section>;
}
