# Flow — primary KinkSync development programme

Owner decision, 29 November 2026: make Flow the overriding development priority within KinkSync.

- Branch: `flow`, forked from `bcff624271ca249ee53330231a0c58b88f1d9a06`.
- Branch preview: https://flow.jordy.beer/
- Existing dev, main and experiment/premium-motion remain untouched comparison baselines.
- This is a priority and execution-order decision, not authorization to merge or deploy to production.
- Pause discretionary redesigns, new features and parallel visual experiments until Flow's gate is met or the owner explicitly redirects priorities. Urgent security, consent, privacy, data-integrity and production reliability incidents remain blocking obligations, not competing feature work.

## Serial delivery gates

| Phase | Deliverable | Exit gate |
|---|---|---|
| F0 | Evidence-based baseline audit: actual dev queue, catalog identifiers, authored prototype, state transitions and browser/CI availability | Identify reusable contracts, divergences, failure cases and verification gaps; record baseline and scope |
| F1 | Typed semantic-depth contract and design, including explicit eligibility, authored question patterns, role/context distinctions, related-topic transitions, independent statuses and invalidation | Contract review against PRODUCT.md, UI-principles.md, DESIGN.md and existing engine; executable acceptance cases before implementation |
| F2 | Migrate the four existing prototype topics to the contract | Preserve semantics, privacy, skip/return, independent user-authored text, and root coverage; regression tests |
| F3 | Expand to approximately twelve deliberately varied catalog topics | Demonstrate reuse rather than one tree per topic, verified catalog ID mapping, no silent inferred preferences |
| F4 | Compare user-requested depth, contextual invitations and natural follow-ups | Evidence of clear agency, restrained transitions and stable controls; avoid persistent repetitive prompts |
| F5 | Functional and visual verification | Relevant CI, unit and end-to-end tests, mobile/Safari/PWA checks, accessibility, actual screenshot comparison, no unexplained failures |
| F6 | Prepare integration with current dev | Reviewable diff and migration strategy; no production promotion without authorization |

## Operating rule

Work on one phase at a time. Fix failing foundations before expansion. Preserve the existing visual identity; no new design system, replacement palette or unrelated feature work. The product doctrine and explicit-consent contract outrank delivery speed. Report evidence and blockers accurately; a READY deployment is not proof of device interaction or passing tests. Prefer bounded review passes to speculative churn.

Current status: F0 next. The existing four-topic prototype and previous model validations are a baseline, not evidence that F0 or F1 has passed.

## Root delivery decision

Owner requested the root page as the working surface, not the old studio path. The canonical model, component and styles now live in `app/_flow/`; `/` renders Flow directly when the branch-specific preview flag is enabled. The old studio route is a compatibility adapter, not the development entry point. The incumbent Home remains available when the flag is off; local development can explicitly opt in using FLOW_PREVIEW=1. The root preview preserves app lock and integrity gates without expanding the onboarding bypass to protected routes. No indexation of the Flow preview. Root browser regression authored; execution remains separate.

## Motion continuity is a baseline acceptance criterion
The owner requested restoration of the coherent tactile language from the original motion study, not its literal Botanical palette. The answer press, material release and progress acknowledgment form one short sequence, followed by a unified reading transition. Reserve root copy space using only authored text and release it for writing and narrow enlarged text. Root answer targets retain DOM identity. Depth, relation and return use distinct but restrained motion. Animation completion never controls persistence. Reduced motion retains the logical path and explicit feedback. Apply this criterion throughout F0–F6, not as optional end-stage decoration. The other flagship journeys remain reference baselines; no claim of cross-journey implementation. The browser cases are authored but not executed in this session. Physical device acceptance is open.

## Physical iPhone screenshot follow-up
Owner supplied light/dark root, context, overview, writing and safety-sheet captures. Root answer positions align in the first and related root captures; stills cannot establish motion quality. The light safety title was nearly invisible and the question atmosphere had a rectangular edge. Correct foreground inheritance in preview dialogs; use the existing ThemeProvider to keep root, browser theme and sheets aligned. Soften the bounded gradient, lighten the idle light-mode material, flatten context and optional-depth affordances, and give overview choices their authored question context. Preserve existing explicit status, privacy and optional-depth rules, including suppression of private depth affordances in the summary. Do not equate cosmetic reduction of the invitation with solving F4 conversational sequencing. Browser checks authored; execution and physical re-review pending.

## Owner-directed recovery — 30 December 2026 (F0)

The owner identified the exact Atelier deployment from `9acd0ef3d7a6bcf87819781a87670ce6bd5741ad` as the promising reference and rejected the loss of cohesion. The direction is now the three original non-linear experiences together, not a standalone four-topic questionnaire. This supersedes the earlier isolated-root delivery and palette decision for the Flow preview only. The established production product doctrine is unchanged.

- Root: the branch-specific preview entry redirects to the original journey overview, so there is one shared JourneyProvider during chapter navigation. The three chapter links and original Botanical composition are primary; the later Discovery is available as a separate experimental route, not a fourth flagship chapter. Its explicit status/depth model and motion remain intact. Discovery still has its own palette and is not yet a unified flagship design.
- Preserve the original `TogetherAtelier`, `RelationshipStudy`, `ConversationStudy`, `world.css`, `editions.css` and their authored transitions; do not rebuild them from screenshots. The original framing is restored for flagship routes on Flow, with the later large-text fixes retained. Flow's actual ThemeProvider carries the light/dark choice through the chapters. Keep settings, notes and fictional drafts together and leave all real profile/consent storage untouched. The onboarding exception is limited to the currently enumerated fictional routes; the lock/integrity gates remain in place.
- Git baseline: `flow` was `5a5a8667`, `dev` `5707c626`, `main` `b468824d`. Flow was 63 commits ahead of both, five behind dev and eight behind main (merge base `38105b66`). The historical Atelier code and CSS were byte-identical between 9acd0ef and Flow; the break in presentation came from the isolated Discovery root and later page framing, not from deletion of Atelier. The main-only changes include profile search and private reveal, questionnaire markers and optional agreements, and a dependency update. Dry-run three-way merge found conflicts in `components/QuestionMarkers.tsx` and `components/TriageDeck.tsx`; main/dev integration is not approved or performed. Do not copy entire Flow into main or dev as a cosmetic fix. Use an explicit integration review of each differing production surface when authorized.
- Next: assess the restored experience in actual mobile Safari/PWA and establish the semantic contract before replacing the original conversation with the newer depth graph. The old and new Discovery flows are sample environments; no live profile, agreement or moment migration is implied. F0 remains open for all remaining acceptance evidence.
- Verified in the local preview production build: all 978 unit tests, Next build (including TypeScript and icon check), and 25 mobile Chromium Playwright cases across Flow, conversation, Discovery, relationship and Atelier. The Atelier handoff invokes its authored Web Animation; Reduced Motion suppresses it; cancel restores focus. A pre-existing writer confirmation could turn a continued-writing click into a submit when React reused a button; distinct keyed action groups and default prevention correct this, with the discard test explicitly checking the uncommitted note never reaches the list. Browser screenshots of the cover, conversation, relationship, agenda and writing plane were inspected, and the long cover heading and surrounding edition colour were corrected. Actual iPhone Safari/installed PWA acceptance, broader incumbent-app tests and integration remain open.
