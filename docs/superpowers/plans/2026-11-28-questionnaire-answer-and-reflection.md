# M1 creative gate · Answering, writing and going back

**Status** — Implemented on the experiment branch. Owner evaluation of automatic progression and cards versus rows remains open at M1. The rehearsal and filmstrip are recorded in the [roadmap](2026-11-26-experience-led-roadmap.md).

## Outcome

In the full questionnaire one status tap is enough. A person can add their own words before choosing, leave a topic unanswered, or correct a tap after the deck has moved. The material study keeps manual Vorige and Volgende so that a selected row stays available for comparison. Use fictional visit memory throughout.

## Starting point

ConversationStudy.tsx already acknowledges a choice immediately and asks conversationSession.ts to advance after 200 ms. The reducer checks the revision and selects an eligible catalogue topic. SelfStudy.tsx already has a per-question note and manual navigation. Its editor currently leaves the five status controls on screen. The full deck has overview editing but no one-step return to the preceding question.

## 1. Make one exchange read naturally

- In both lab studies, try “Spreekt het je aan om samen af te spreken wie de leiding neemt?” for the opening topic. Keep catalogue IDs, definitions, the five house labels and their order. Use the current treatment as a visual control.
- For an engine-selected continuation to agreed titles, try “Spreekt het je aan om daar afgesproken titels bij te gebruiken?” Only use “daar” when coming directly from the relevant topic. Direct entry, unrelated transitions and overview editing need standalone wording.
- Rehearse Heel graag, Misschien, Voor hen and Harde grens aloud. Preserve the subject and direction of the catalogue entry. A hard boundary uses the existing topic-break rule. A free-text note never influences eligibility.

## 2. Give writing its own interaction state

- In ConversationStudy.tsx make **In mijn woorden** reachable before the first answer. In SelfStudy.tsx use the same writing behaviour. The writing view replaces the answer group and question navigation with the prompt, a labelled textarea, **Bewaar** and **Annuleer**. Preserve topic identity in the heading.
- With no status, ask a neutral topic-specific question such as “Wat wil je hierover kwijt?” In the manual study or when revisiting an explicit Misschien, “Waar hangt dat voor jou van af?” fits. Choosing Misschien in the running deck advances at the same speed as the other statuses.
- Bewaar returns to the same question and keeps the note with that topic in visit memory. The status, counts and queue stay as they were. Annuleer restores the previously saved text. Later can defer a note-only topic, which remains unanswered. Reopening it restores access to the note. A deliberate second opening is required to display saved words.
- Conceal editor content on background, lock and navigation. Retain an interrupted draft in visit memory for deliberate reopening on that topic. Clear drafts and saved notes on lab reset or reload. Do not render note text in overview, comparison or transition copies.
- Use the existing conversation entry comment if tests confirm a note-only entry remains eligible and unanswered. Otherwise keep a topic-keyed note map in the lab session. Keep writer state separate from questionnaire choice logic.

## 3. Make automatic progression reversible

- Extend conversationSession.ts with visit history of actual displayed topic IDs and explicit return state. Record an acknowledged topic once on advance or deferral. **Vorige** restores its existing status, flags and words and cancels pending advancement. Opening a previous answer must never itself start a timer.
- A changed status in the deck acknowledges and advances once. When the previous answer changes, recompute the next eligible topic through the existing selector. Drop stale forward history so an invalidated probe cannot reappear. For an unchanged answer provide **Verder** on the returned view to resume without toggling the stored choice. Overview editing keeps its existing explicit return.
- Keep immediate logical selection, equal feedback for all five statuses, the existing 200 ms acknowledgement as the starting value, and native button activation. Opening the writer or returning invalidates any queued callback. Guard repeat activation during the handoff from acting on the next topic. Browser Back remains route navigation.
- Preserve focus across ordinary answers. On writer entry focus the textarea, on close restore its trigger, and announce the next question once. Reduced motion keeps the same choices and progression with static feedback.

## 4. Compare two answer layouts independently

In the material study offer current cards and a single list of five full-width rows. Keep the same wording, status marks, dashed boundary cue, materials, palette and order in both. On a wider display the hint can sit alongside the label. At narrow widths or enlarged type it wraps underneath. Reserve space for the selected check and keep tap targets at least 44px. Switching layout or material preserves the selection. Keep the full deck's shipping candidate provisional until the comparison.

## 5. Evidence and decision

1. Extend __tests__/journeyConversation.test.ts with note-only eligibility, deferral and return, interrupted timers, rapid correction, and positive → hard boundary invalidation. Observe each new behavioural assertion fail before implementing it.
2. Extend e2e/hotter-journey-conversation.spec.ts and e2e/hotter-journey.spec.ts. Exercise answering in one tap, writing before any status, Save/Cancel, Later with a note, Vorige after auto-advance, interruption during the acknowledgement, keyboard return focus, and manual material comparison. Confirm no status buttons appear in the writing view and no private text remains mounted after concealment.
3. Rehearse all five answers at 390px, 320px with 200% text, and desktop. Compare Botanical Dusk with Control, full and reduced motion. Capture the question, writer, acknowledgement and correction. Check repeated taps, stable answer positions and storage isolation. Run focused browser tests, unit suite, icon audit and preview build. Report physical iPhone results separately from emulation.
4. On the verified experiment preview, judge whether the headline can be answered without reading the hint, whether the transition makes sense, and whether the fifth row feels as easy to choose as the first. Record the owner's layout choice or decision to iterate in the roadmap. Stop at M1 creative approval.
