"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, EyeSlash, Star } from "@phosphor-icons/react";
import { STATUS_HINT, STATUS_LABEL, STATUS_ORDER } from "@/lib/statusLabels";
import { QUESTIONS, type QuestionId } from "./fixtures";
import TopicWriter from "./TopicWriter";
import { useJourney } from "./JourneyProvider";

const prompts: Record<QuestionId, { opening: string; reflection: string }> = {
  lead: { opening: "Spreekt het je aan om samen af te spreken wie de leiding neemt?", reflection: "Wat zou jij vooraf willen afspreken over wie de leiding neemt?" },
  titles: { opening: "Spreekt het je aan om afgesproken titels te gebruiken?", reflection: "Welke woorden passen bij jou, en wanneer gebruik je liever je naam?" },
  rest: { opening: "Wil je na een intens moment samen tot rust komen?", reflection: "Waar heb jij na een intens moment behoefte aan?" },
};

export default function SelfStudy() {
  const { world, index, setIndex, answers, updateAnswer } = useJourney();
  const [writing, setWriting] = useState(false);
  const writerTrigger = useRef<HTMLButtonElement>(null);
  const question = QUESTIONS[index];
  const answer = answers[question.id];
  const selected = answer?.status ?? null;
  const offset = question.meaning.indexOf(question.emphasis);

  function closeWriter() {
    setWriting(false);
    requestAnimationFrame(() => {
      if (!document.hidden) writerTrigger.current?.focus();
    });
  }
  return <section className="journey-self">
    <div className="journey-questionhead">
      <div className="journey-questionmeta"><span>{question.category}</span><span>{index + 1} / {QUESTIONS.length}</span></div>
      <div className="journey-questioncopy" key={question.id} aria-live="polite">
        {writing || world === "control" ? <h1>{question.title}</h1> : <>
          <h1>{prompts[question.id].opening}</h1>
          <h2 className="self-subject">{question.title}</h2>
        </>}
        {!writing && <p>{question.meaning.slice(0, offset)}<em>{question.emphasis}</em>{question.meaning.slice(offset + question.emphasis.length)}</p>}
      </div>
    </div>
    <div className="journey-response">
      {writing ? <TopicWriter
        draftKey={`self:${question.id}`}
        prompt={selected === "maybe" ? "Waar hangt dat voor jou van af?" : prompts[question.id].reflection}
        saved={answer?.words ?? ""}
        onSave={words => updateAnswer(question.id, { words })}
        onClose={closeWriter}
      /> : <>
      <div className="journey-answers" role="group" aria-label="Jouw antwoord">
        {STATUS_ORDER.map(status => <button key={status} type="button" className="journey-answer" data-status={status} aria-pressed={selected === status} onClick={() => updateAnswer(question.id, { status: selected === status ? null : status })}>
          <span className="journey-mark" aria-hidden="true"><span/><Check size={16} weight="bold" aria-hidden="true" /></span>
          <span className="journey-answertext"><strong>{STATUS_LABEL[status]}</strong><small>{STATUS_HINT[status]}</small></span>
        </button>)}
      </div>
      <div className="journey-flags" role="group" aria-label="Context bij je antwoord">
        <button type="button" aria-pressed={!!answer?.private} onClick={() => updateAnswer(question.id, { private: !answer?.private })}><EyeSlash size={19} aria-hidden="true" /> Privé</button>
        <button type="button" aria-pressed={!!answer?.curious} onClick={() => updateAnswer(question.id, { curious: !answer?.curious })}><Star size={19} aria-hidden="true" /> Nieuwsgierig</button>
      </div>
      <div className="journey-step">
        <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft size={17} aria-hidden="true"/> Vorige</button>
        <button type="button" disabled={index === QUESTIONS.length - 1} onClick={() => setIndex(index + 1)}>Volgende <ArrowRight size={17} aria-hidden="true"/></button>
      </div>
      <button type="button" className="journey-textaction" ref={writerTrigger} onClick={() => setWriting(true)}>
        {answer?.words ? "Mijn woorden bekijken" : "In mijn woorden"}
      </button>
      <details className="journey-context" key={"detail-" + question.id}><summary>Meer over deze vraag</summary><p>{question.detail}</p></details>
      <Link className="journey-nextlink" href="/hotter/journey/self/conversation">Volledige vragenlijst <ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="journey-nextlink" href="/hotter/journey/connection/people">Bekijk twee voorbeeldperspectieven <ArrowRight size={17} aria-hidden="true"/></Link>
      </>}
    </div>
  </section>;
}
