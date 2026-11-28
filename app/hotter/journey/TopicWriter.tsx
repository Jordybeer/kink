"use client";

import { useEffect, useId, useRef, useState } from "react";
import { topicDrafts } from "./JourneyProvider";

type Props = {
  prompt: string;
  saved: string;
  draftKey: string;
  onSave: (text: string) => void;
  onClose: () => void;
};

export default function TopicWriter({ prompt, saved, draftKey, onSave, onClose }: Props) {
  const fieldId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(() => topicDrafts().get(draftKey) ?? saved);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    function concealWhenHidden() { if (document.hidden) onClose(); }
    document.addEventListener("visibilitychange", concealWhenHidden);
    window.addEventListener("pagehide", onClose);
    return () => {
      document.removeEventListener("visibilitychange", concealWhenHidden);
      window.removeEventListener("pagehide", onClose);
    };
  }, [onClose]);

  function close() {
    topicDrafts().delete(draftKey);
    onClose();
  }
  return <form className="topic-writer" onSubmit={event => {
    event.preventDefault();
    onSave(value.trim());
    close();
  }} onKeyDown={event => {
    if (event.key === "Escape" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      close();
    }
  }}>
    <label htmlFor={fieldId}>{prompt}</label>
    <textarea id={fieldId} ref={input} rows={4} value={value} onChange={event => {
      setValue(event.target.value);
      topicDrafts().set(draftKey, event.target.value);
    }} />
    <div className="journey-writeractions">
      <button type="button" onClick={close}>Annuleer</button>
      <button type="submit" className="journey-primary">Bewaar</button>
    </div>
  </form>;
}
