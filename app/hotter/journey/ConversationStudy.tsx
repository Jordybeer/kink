"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, EyeSlash, Star, ShieldCheck, Info, PencilSimple, Clock, ListBullets } from "@phosphor-icons/react";
import { STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from "@/lib/statusLabels";
import { kinkCategoryLabel } from "@/lib/kinks";
import { getQuestionnairePresentation } from "@/lib/questionnairePresentation";
import { useJourney } from "./JourneyProvider";
import { getConversationRound, getConversationTopic, startConversation, transitionConversation, type ConversationAction } from "./conversationSession";
import TopicWriter from "./TopicWriter";
import "./conversation.css";

const HOLD_MS = 200;

export default function ConversationStudy() {
  const { conversation, setConversation } = useJourney();
  const initial = useMemo(() => startConversation(), []);
  const [writerId, setWriterId] = useState<string | null>(null);
  const writerTrigger = useRef<HTMLButtonElement>(null);
  const pressedTopic = useRef<string | null>(null);
  const lastTap = useRef<{ id: string; status: string; at: number } | null>(null);
  const state = conversation ?? initial;
  const heading = useRef<HTMLHeadingElement>(null);
  const focusAfterNavigation = useRef(false);
  const questionHead = useRef<HTMLDivElement>(null);
  const previousWidth = useRef(0);
  const readingHeight = useRef(0);
  const round = useMemo(() => getConversationRound(state.entries), [state.entries]);
  const activeId = state.mode === "edit" ? state.editId : state.current?.id;
  const topic = activeId ? getConversationTopic(activeId) : undefined;
  const presentation = topic ? getQuestionnairePresentation(topic) : null;
  const entry = activeId ? state.entries[activeId] : undefined;
  const followup = state.mode === "deck" && state.current?.relation === "followup";
  const complement = state.mode === "deck" && state.current?.relation === "complement";
  const fromLead = followup && state.history.at(-1)?.id === "dominance_submission";
  const title = topic?.id === "dominance_submission"
    ? "Spreekt het je aan om samen af te spreken wie de leiding neemt?"
    : topic?.id === "titels_aanspreekvormen"
      ? fromLead ? "Spreekt het je aan om daar afgesproken titels bij te gebruiken?" : "Spreken afgesproken titels je aan?"
      : presentation?.title;
  const phrase = topic?.id === "titels_aanspreekvormen" && presentation
    ? ["afgesproken titels", "Vaste titels"].find(text => presentation.essence.includes(text))
    : undefined;
  const answered = Object.entries(state.entries).filter(([, value]) => value.status != null);
  const eligibleDeferred = state.deferred.filter(id => round.queue.some(item => item.kink.id === id));
  const isOverview = state.mode === "overview" || !topic || !presentation;

  function dispatch(action: ConversationAction) {
    setConversation(previous => transitionConversation(previous ?? initial, action));
  }

  function navigate(direction: "back" | "forward") {
    focusAfterNavigation.current = true;
    dispatch({ type: direction });
  }

  useLayoutEffect(() => {
    if (!focusAfterNavigation.current || !heading.current) return;
    focusAfterNavigation.current = false;
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [state.revision, state.mode]);

  useEffect(() => {
    if (!state.pending || state.mode !== "deck") return;
    const revision = state.revision;
    const timer = window.setTimeout(() => setConversation(previous => transitionConversation(previous ?? initial, { type: "advance", revision })), HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [state.pending, state.revision, state.mode, initial, setConversation]);

  useEffect(() => {
    // Preserve the thumb/keyboard target during automatic progression. Only move focus
    // when the user explicitly changes reading mode or reaches the end.
    heading.current?.focus({ preventScroll: true });
  }, [state.mode, isOverview]);

  useEffect(() => {
    function interrupt() {
      setConversation(previous => previous?.pending ? transitionConversation(previous, { type: "interrupt" }) : previous);
    }
    function onVisibility() { if (document.hidden) interrupt(); }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      interrupt();
    };
  }, [setConversation]);

  useLayoutEffect(() => {
    const node = questionHead.current;
    if (!node || isOverview) return;
    if (writerId) {
      node.style.removeProperty("min-height");
      return;
    }
    // Retain reading space across a handoff. Larger type and longer topics can grow freely.
    function reserveSpace() {
      if (!node) return;
      if (previousWidth.current !== node.clientWidth) {
        previousWidth.current = node.clientWidth;
        readingHeight.current = 0;
        node.style.removeProperty("min-height");
      }
      const height = Math.ceil(node.getBoundingClientRect().height);
      readingHeight.current = Math.max(readingHeight.current, height);
      node.style.minHeight = readingHeight.current + "px";
    }
    reserveSpace();
    const observer = new ResizeObserver(reserveSpace);
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeId, writerId, isOverview]);

  if (isOverview) return <section className="journey-selfoverview">
    <div className="journey-questionhead">
      <div className="conversation-personline"><span className="conversation-avatar" aria-hidden="true">N</span><span>Noor · Voorbeeldprofiel</span></div>
      <h1 ref={heading} tabIndex={-1}>{state.mode === "overview" ? "Mijn perspectief" : eligibleDeferred.length ? "Voor nu klaar" : "Je ronde is afgerond"}</h1>
      <p>{answered.length ? "Dit heb je zelf aangegeven. Je kunt je antwoorden altijd opnieuw bekijken." : "Neem de tijd. Je hoeft geen antwoord te geven om verder te mogen."}</p>
    </div>
    <div className="journey-response">
      {!state.current && state.history.length > 0 && <button type="button" className="journey-textaction" onClick={() => navigate("back")}><ArrowLeft size={17} aria-hidden="true"/> Vorige</button>}
      {state.current && <button className="journey-primary conversation-resume" type="button" onClick={() => dispatch({ type: "resume" })}>Verder ontdekken <ArrowRight size={18} aria-hidden="true"/></button>}
      {eligibleDeferred.length > 0 && <button className="journey-textaction conversation-revisit" type="button" onClick={() => dispatch({ type: "revisit" })}><Clock size={18} aria-hidden="true"/> Toon uitgestelde vragen</button>}
      <section className="conversation-ledger">
        <h2>Mijn antwoorden</h2>
        {answered.length === 0 && <p className="journey-muted">Nog geen antwoorden gegeven.</p>}
        {answered.map(([id, value]) => {
          const kink = getConversationTopic(id);
          if (!kink || !value.status) return null;
          return <div key={id} className="conversation-ledgerrow">
            <div><h3>{getQuestionnairePresentation(kink).title}</h3>
              <p>{value.privateResponse ? "Privéantwoord" : STATUS_LABEL[value.status]}</p>
              {value.curious && <small>Nieuwsgierig</small>}
            </div>
            <button type="button" aria-label={"Bewerk " + getQuestionnairePresentation(kink).title} onClick={() => dispatch({ type: "edit", id })}><PencilSimple size={19} aria-hidden="true"/></button>
          </div>;
        })}
      </section>
      {eligibleDeferred.length > 0 && <section className="conversation-ledger">
        <h2>Voor later</h2>
        <p className="journey-muted">Deze onderwerpen zijn nog niet beantwoord.</p>
        {eligibleDeferred.map(id => {
          const kink = getConversationTopic(id);
          return kink ? <div key={id} className="conversation-deferred">{getQuestionnairePresentation(kink).title}</div> : null;
        })}
      </section>}
      <Link href="/hotter/journey/connection/people" className="journey-nextlink">Bekijk voorbeeldperspectieven <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link href="/hotter/journey/self" className="conversation-reference">Terug naar de materiaalproef</Link>
    </div>
  </section>;

  const id = topic.id;
  const selected = entry?.status ?? null;
  const writing = writerId === id;
  function closeWriter() {
    setWriterId(null);
    if (!document.hidden) requestAnimationFrame(() => writerTrigger.current?.focus({ preventScroll: true }));
  }
  const offset = phrase ? presentation.essence.indexOf(phrase) : -1;
  return <section className="journey-conversation" data-writing={writing} data-topic={id} data-relation={state.mode === "edit" ? "edit" : state.current?.relation} data-pending={state.pending}>
    <div ref={questionHead} className="journey-questionhead">
      <div className="journey-questionmeta">
        <span className="conversation-personline"><span className="conversation-avatar" aria-hidden="true">N</span> Noor</span>
        <span>{round.coverage.answered} / {round.coverage.total} onderwerpen</span>
      </div>
      <div className="conversation-cue"><span>{kinkCategoryLabel(topic.category)}</span><span>{state.mode === "edit" ? "Antwoord bewerken" : followup ? "Vervolgvraag" : complement ? "Ander perspectief" : ""}</span></div>
      <div className="journey-questioncopy conversation-copy" key={id}>
        <h1 ref={heading} tabIndex={-1}>{writing ? presentation.title : followup && !phrase ? <span className="conversation-emphasis">{title}</span> : title}</h1>
        {!writing && <p>{followup && phrase && offset >= 0 ? <>{presentation.essence.slice(0, offset)}<span className="conversation-emphasis">{phrase}</span>{presentation.essence.slice(offset + phrase.length)}</> : presentation.essence}</p>}
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">{(followup ? "Vervolgvraag: " : "") + title}</span>
    </div>
    <div className="journey-response">
      {writing ? <TopicWriter
        saved={entry?.comment ?? ""}
        draftKey={"conversation:" + id}
        prompt={selected === "maybe" ? "Waar hangt dat voor jou van af?" : "Wat wil je hierover kwijt?"}
        onSave={words => dispatch({ type: "words", id, words })}
        onClose={closeWriter}
      /> : <>
      <button type="button" className="journey-textaction conversation-writer-trigger" ref={writerTrigger} onClick={() => {
        dispatch({ type: "interrupt" });
        setWriterId(id);
      }}><PencilSimple size={17} aria-hidden="true"/>{entry?.comment ? "Mijn woorden bekijken" : "In mijn woorden"}</button>
      <div className="journey-answers" role="group" aria-label="Jouw antwoord">
        {STATUS_ORDER.map(status => <button key={status} type="button" className="journey-answer" data-status={status} aria-pressed={selected === status} onPointerDown={() => { pressedTopic.current = id; }}
          onPointerCancel={() => { pressedTopic.current = null; }}
          onKeyDown={event => {
            if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
          }}
          onClick={event => {
            const pointer = event.detail > 0;
            const previous = lastTap.current;
            const now = performance.now();
            if (pointer && (pressedTopic.current !== id || (previous && previous.id !== id && previous.status === status && now - previous.at < 350))) return;
            if (pointer) lastTap.current = { id, status, at: now };
            dispatch({ type: "choose", id, status });
          }}>
          <span className="journey-mark" aria-hidden="true"><span/><Check size={16} weight="bold" aria-hidden="true"/></span>
          <span className="journey-answertext"><strong>{STATUS_LABEL[status]}</strong><small>{STATUS_HINT[status]}</small></span>
        </button>)}
      </div>
      <div className="conversation-contextcontrols">
        <div className="journey-flags" role="group" aria-label="Context bij je antwoord">
          <button type="button" aria-pressed={!!entry?.privateResponse} onClick={() => dispatch({ type: "flag", id, flag: "privateResponse" })}><EyeSlash size={18} aria-hidden="true"/> Privé</button>
          <button type="button" aria-pressed={!!entry?.curious} onClick={() => dispatch({ type: "flag", id, flag: "curious" })}><Star size={18} aria-hidden="true"/> Nieuwsgierig</button>
        </div>
        <div className="journey-flags conversation-agreements" role="group" aria-label="Aandachtspunten bij je antwoord">
          <button type="button" aria-pressed={!!entry?.tags?.includes("vraag eerst")} onClick={() => dispatch({ type: "tag", id, tag: "vraag eerst" })}><ShieldCheck size={18} aria-hidden="true"/> Eerst vragen</button>
          <button type="button" aria-pressed={!!entry?.tags?.includes("eerste keer")} onClick={() => dispatch({ type: "tag", id, tag: "eerste keer" })}><span className="conversation-firstmark" aria-hidden="true">1</span> Eerste keer</button>
        </div>
      </div>
      <div className="conversation-actions">
        {state.mode === "edit" ? <button className="journey-textaction" type="button" onClick={() => dispatch({ type: "overview" })}><ArrowLeft size={17} aria-hidden="true"/> Terug naar mijn perspectief</button> : <>
          <button className="journey-textaction" type="button" disabled={!state.history.length} onClick={() => navigate("back")}><ArrowLeft size={17} aria-hidden="true"/> Vorige</button>
          {state.returned && !state.pending && <button type="button" className="journey-textaction" onClick={() => navigate("forward")}>Verder <ArrowRight size={17} aria-hidden="true"/></button>}
          <button className="journey-textaction" type="button" disabled={state.pending || selected !== null} onClick={() => dispatch({ type: "skip", id })}><Clock size={17} aria-hidden="true"/> Later</button>
          <button className="journey-textaction" type="button" onClick={() => dispatch({ type: "overview" })}><ListBullets size={17} aria-hidden="true"/> Voor nu klaar</button>
        </>}
      </div>
      <div key={id} className="conversation-reading">
        {presentation.details && <details className="journey-context"><summary><Info size={17} aria-hidden="true"/> Meer over {presentation.title}</summary><p>{presentation.details}</p></details>}
        {topic.safetyNote && <details className="journey-context"><summary><ShieldCheck size={17} aria-hidden="true"/> Veiligheid</summary><p>{topic.safetyNote}</p></details>}
        <details className="journey-context"><summary>Wat betekenen mijn keuzes?</summary><p>Een antwoord beschrijft jouw voorkeur, niet je toestemming voor een moment. Privé houdt een antwoord verborgen in het overzicht. Nieuwsgierig en aandachtspunten zijn afzonderlijke markeringen.</p></details>
      </div>
      <Link href="/hotter/journey/self" className="conversation-reference">Vergelijk met de materiaalproef</Link>
      </>}
    </div>
  </section>;
}
