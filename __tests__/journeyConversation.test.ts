import { describe, expect, it } from "vitest";
import { getConversationRound, startConversation, transitionConversation } from "@/app/hotter/journey/conversationSession";
import { questionnaireCanonicalProbeTarget } from "@/lib/questionnaireMetadata";

describe("journey conversation", () => {
  it("uses the real canonical probe after a positive response and never pre-fills it", () => {
    const initial = startConversation();
    const id = initial.current!.id;
    const target = questionnaireCanonicalProbeTarget(id);
    expect(id).toBe("dominance_submission");
    const holding = transitionConversation(initial, { type: "choose", id, status: "yes" });
    expect(holding.entries[id].status).toBe("yes");
    expect(holding.current!.id).toBe(id);
    const next = transitionConversation(holding, { type: "advance", revision: holding.revision });
    expect(next.current!.id).toBe(target);
    expect(next.current!.relation).toBe("followup");
    expect(next.entries[target!]?.status ?? null).toBeNull();
    const answered = transitionConversation(next, { type: "choose", id: target!, status: "yes" });
    const after = transitionConversation(answered, { type: "advance", revision: answered.revision });
    expect(after.current?.relation).not.toBe("followup");
  });

  it("does not cue a canonical probe after a hard limit", () => {
    const initial = startConversation();
    const id = initial.current!.id;
    const holding = transitionConversation(initial, { type: "choose", id, status: "hard_no" });
    const next = transitionConversation(holding, { type: "advance", revision: holding.revision });
    expect(next.current!.id).not.toBe(questionnaireCanonicalProbeTarget(id));
    expect(next.current!.relation).toBe("new");
    expect(next.entries[id].status).toBe("hard_no");
  });

  it("keeps per-topic privacy, curiosity and agreement markers separate from answers", () => {
    let state = startConversation();
    const id = state.current!.id;
    state = transitionConversation(state, { type: "flag", id, flag: "privateResponse" });
    state = transitionConversation(state, { type: "flag", id, flag: "curious" });
    state = transitionConversation(state, { type: "tag", id, tag: "vraag eerst" });
    expect(state.entries[id]).toMatchObject({ status: null, privateResponse: true, curious: true, tags: ["vraag eerst"] });
    state = transitionConversation(state, { type: "skip", id });
    expect(state.deferred).toContain(id);
    expect(state.entries[id].status).toBeNull();
    expect(state.entries[state.current!.id]?.privateResponse).toBeUndefined();
  });

  it("defers every eligible topic once, then offers an explicit revisit", () => {
    let state = startConversation();
    const seen = new Set<string>();
    for (let i = 0; state.current && i < 1000; i++) {
      const id = state.current.id;
      expect(seen.has(id)).toBe(false);
      seen.add(id);
      state = transitionConversation(state, { type: "skip", id });
    }
    expect(state.current).toBeNull();
    expect(seen.size).toBeGreaterThan(1);
    expect(state.deferred).toHaveLength(seen.size);
    expect(Object.values(state.entries).filter(e => e.status != null)).toHaveLength(0);
    const revisited = transitionConversation(state, { type: "revisit" });
    expect(revisited.current).not.toBeNull();
    expect(revisited.deferred).toHaveLength(0);
  });

  it("ignores stale timers and stale topic events; edits preserve explicit meaning", () => {
    let state = startConversation();
    const id = state.current!.id;
    state = transitionConversation(state, { type: "choose", id, status: "yes" });
    const oldRevision = state.revision;
    state = transitionConversation(state, { type: "choose", id, status: "maybe" });
    expect(transitionConversation(state, { type: "advance", revision: oldRevision })).toBe(state);
    state = transitionConversation(state, { type: "advance", revision: state.revision });
    expect(transitionConversation(state, { type: "choose", id, status: "yes" })).toBe(state);
    state = transitionConversation(state, { type: "overview" });
    state = transitionConversation(state, { type: "edit", id });
    state = transitionConversation(state, { type: "choose", id, status: "hard_no" });
    expect(state.pending).toBe(false);
    expect(state.entries[id].status).toBe("hard_no");
    state = transitionConversation(state, { type: "overview" });
    expect(state.mode).toBe("overview");
  });

  it("keeps a note-only topic eligible and preserves notes through deferral, return and correction", () => {
    const initial = startConversation();
    const id = initial.current!.id;
    const words = "Ik wil eerst mijn grenzen bespreken.";
    const noted = transitionConversation(initial, { type: "words", id, words });
    expect(noted.entries[id]).toMatchObject({ status: null, comment: words });
    expect(getConversationRound(noted.entries).coverage.answered).toBe(0);
    expect(getConversationRound(noted.entries).queue.map(item => item.kink.id))
      .toEqual(getConversationRound(initial.entries).queue.map(item => item.kink.id));
    const skipped = transitionConversation(noted, { type: "skip", id });
    const back = transitionConversation(skipped, { type: "back" });
    expect(back.current).toEqual(initial.current);
    expect(back.entries[id].comment).toBe(words);
    expect(back.returned).toBe(true);
    expect(transitionConversation(back, { type: "forward" }).current).toEqual(skipped.current);
    const choice = transitionConversation(back, { type: "choose", id, status: "yes" });
    const advanced = transitionConversation(choice, { type: "advance", revision: choice.revision });
    expect(advanced.current?.relation).toBe("followup");
    expect(advanced.deferred).not.toContain(id);
    expect(advanced.entries[id].comment).toBe(words);
  });

  it("restores the visited sequence once, then drops invalidated forward topics on a correction", () => {
    const first = startConversation();
    const id = first.current!.id;
    const yes = transitionConversation(first, { type: "choose", id, status: "yes" });
    const followup = transitionConversation(yes, { type: "advance", revision: yes.revision });
    const next = transitionConversation(followup, { type: "skip", id: followup.current!.id });
    const backOnce = transitionConversation(next, { type: "back" });
    const backTwice = transitionConversation(backOnce, { type: "back" });
    expect(backTwice.current).toEqual(first.current);
    expect(backTwice.pending).toBe(false);
    expect(backTwice.entries[id].status).toBe("yes");
    const replay = transitionConversation(backTwice, { type: "forward" });
    expect(replay.current).toEqual(followup.current);
    expect(transitionConversation(replay, { type: "forward" }).current).toEqual(next.current);
    const corrected = transitionConversation(backTwice, { type: "choose", id, status: "hard_no" });
    expect(transitionConversation(corrected, { type: "advance", revision: yes.revision })).toBe(corrected);
    const after = transitionConversation(corrected, { type: "advance", revision: corrected.revision });
    expect(after.current!.id).not.toBe(followup.current!.id);
    expect(after.current!.relation).toBe("new");
    expect(after.history.map(item => item.id)).toEqual([id]);
    expect(transitionConversation(after, { type: "advance", revision: corrected.revision })).toBe(after);
  });

  it("invalidates an interrupted acknowledgement, then resumes only on explicit forward", () => {
    const first = startConversation();
    const id = first.current!.id;
    const selected = transitionConversation(first, { type: "choose", id, status: "yes" });
    const stopped = transitionConversation(selected, { type: "interrupt" });
    expect(stopped.pending).toBe(false);
    expect(stopped.returned).toBe(true);
    expect(transitionConversation(stopped, { type: "advance", revision: selected.revision })).toBe(stopped);
    const written = transitionConversation(stopped, { type: "words", id, words: "Voor dit moment." });
    expect(written.current).toEqual(first.current);
    const next = transitionConversation(written, { type: "forward" });
    expect(next.current?.relation).toBe("followup");
    expect(next.history.map(item => item.id)).toEqual([id]);
    expect(transitionConversation(next, { type: "words", id, words: "Stale" })).toBe(next);
  });
});

it("does not revive a deferred follow-up via Back after the opening answer becomes a hard limit", () => {
  let state = startConversation();
  const id = state.current!.id;
  state = transitionConversation(state, { type: "choose", id, status: "yes" });
  state = transitionConversation(state, { type: "advance", revision: state.revision });
  const probe = state.current!.id;
  state = transitionConversation(state, { type: "skip", id: probe });
  state = transitionConversation(state, { type: "overview" });
  state = transitionConversation(state, { type: "edit", id });
  state = transitionConversation(state, { type: "choose", id, status: "hard_no" });
  state = transitionConversation(state, { type: "overview" });
  state = transitionConversation(state, { type: "resume" });
  state = transitionConversation(state, { type: "back" });
  expect(state.current?.id).toBe(id);
  expect(state.entries[probe]?.status).toBeUndefined();
});

it("retains explicit answers and notes without replaying a withdrawn cue", () => {
  let state = startConversation();
  const id = state.current!.id;
  state = transitionConversation(state, { type: "choose", id, status: "willing" });
  state = transitionConversation(state, { type: "advance", revision: state.revision });
  const probe = state.current!.id;
  state = transitionConversation(state, { type: "words", id: probe, words: "Mijn eigen woorden" });
  state = transitionConversation(state, { type: "choose", id: probe, status: "maybe" });
  state = transitionConversation(state, { type: "advance", revision: state.revision });
  state = transitionConversation(state, { type: "overview" });
  state = transitionConversation(state, { type: "edit", id });
  state = transitionConversation(state, { type: "choose", id, status: "hard_no" });
  state = transitionConversation(state, { type: "overview" });
  expect(state.entries[probe]).toMatchObject({ status: "maybe", comment: "Mijn eigen woorden" });
  expect(state.history.at(-1)).toMatchObject({ id: probe, relation: "new", continuation: false });
});
