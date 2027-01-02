# KinkSync Design Context

`DESIGN.md` describes the current visual world and the design decisions future agents should preserve. It does **not** outrank `UI-principles.md`. When aesthetics conflict with consent, safety, privacy, readability or stable interaction geometry, the higher principle wins.

## Authority order for UI work

Read and apply in this order:

1. `PRODUCT.md` for durable product truth and non-goals;
2. `UI-principles.md` for binding interface doctrine and conflict priority;
3. this `DESIGN.md` for the current visual language and surface-level decisions;
4. `corrections.md` for known mistakes and regressions;
5. the incumbent implementation, screenshots and tests as evidence of what currently ships.

Impeccable, `frontend-design`, screenshots, trends and agent taste are review lenses only. They may sharpen the work but may not replace this hierarchy.

## Surface mode

KinkSync's product UI is primarily **Operate with room for reflection**.

The user is doing real tasks, but speed is not the only success metric. Interfaces should be scannable and stable while still leaving enough air to think about sensitive choices.

## Emotional target

The product should feel:

- private;
- intimate;
- editorial rather than corporate;
- warm rather than clinical;
- adult rather than gimmicky;
- calm but not sterile;
- designed, without constantly announcing that it was designed.

A useful test: the screen should feel like a thoughtful private space, not a dashboard assembled from component-library cards.

## Core visual language

### Typography

- Editorial/display serif is reserved for brand identity, names, meaningful headings and selected section moments.
- Body copy, metadata and controls use the established sans/body system.
- Use existing font variables and components. Do not introduce a new font family locally to solve one surface.
- Hierarchy comes from scale, weight, whitespace and placement before borders or badges.

### Colour

Use semantic design roles from `app/design-role-tokens.css`. Do not hard-code new mode-specific colours inside components when an existing role expresses the intent.

Current palette character:

- dark base: near-black charcoal with warm charcoal surfaces;
- light base: warm near-white with pink/lilac undertone;
- matte rose/salmon carries action and progress;
- sage carries identity and focus in dark mode, lavender in light mode;
- status hues retain their semantic meaning.

Colour can be expressive while visual weight stays restrained.

### Geometry

- Mobile page gutter is the shared token, currently 1.25rem on small screens.
- Minimum touch target is 2.75rem / 44px.
- Respect safe areas, browser viewport behaviour and installed-PWA geometry explicitly.
- Browser and installed PWA may expose different chrome, but content should not reserve invisible controls.
- Repeated interaction geometry must stay stable.

### Depth

Use depth sparingly. Shadows, borders, glow and tinted surfaces are accents, not default wrappers.

One meaningful feature surface is stronger than five equally decorated cards.

## Container discipline

This is a locked design direction.

**Do not wrap every concept in a card. Do not nest cards merely to create hierarchy.**

Prefer, in order:

1. whitespace and grouping;
2. typography and alignment;
3. subtle dividers;
4. a shared surface when a group truly needs containment;
5. a distinct feature surface only when an action or concept deserves focal weight.

Avoid "container lasagne": card inside card, bordered pill inside card, then another bordered section immediately below.

Ordinary labels should not become pills merely because a pill component exists. Metadata should usually read as metadata.

## Home

### Shared masthead

Empty and populated Home use the same brand masthead and the same post-masthead rhythm. The wordmark and subtitle are one identity block, not separate page content.

Do not independently nudge empty and populated Home unless there is a real behavioural reason. A spacing fix that makes one state pretty while breaking the other is a regression.

Home's 44px GearSix utility opens `Instellingen` directly and receives focus back
when the sheet closes. Content routes retain their overflow actions. Keep the
centered wordmark and subtitle; enlarged text may wrap the name at Kink/Sync and
grow the masthead without shrinking or clipping text. Fixed utility slots retain
their touch budget, including the offline state.

Both Home states expose quiet 44px `Over KinkSync` and `Privacy & veiligheid`
links. They belong to the existing composition, without another surface.

### Empty Home

The first-profile state may use one deliberate feature surface because it is the entire activation task.

Hierarchy:

1. create my profile;
2. scan/import a partner profile;
3. restore an existing backup as tertiary utility.

The feature surface retains its primary profile action. `Scan gedeeld profiel`
uses a generous borderless secondary row, without a tinted icon container.
Backup sits below it as tertiary utility with exactly `Heb je al een back-up?`
and `Importeer back-up`; no secondary tinted or bordered boxes belong here.

Restore reuses the established import path. Its existing reading state shows
polite `Back-up lezen…` feedback and disables duplicate activation and file
inputs, including the same operation's Settings entry. Invalid scans retain
the diagnosis and dismissal, ask for a new code and offer `Opnieuw scannen`
through the existing scanner.

### Populated Home

The current heavy stack of bordered surfaces is an anti-reference for the next refinement.

Locked direction:

- section heading should be simply `Mijn profielen`; a redundant right-aligned profile count adds noise when the profiles are already visible;
- profile entries should read primarily as **content/people**, not independent dashboard cards competing for attention;
- profile rows may share a flatter grouping with whitespace/dividers rather than one heavy container per person;
- `Vergelijk` may retain stronger feature-surface treatment because it represents a combined action across profiles;
- Contracts, Scenes and Agenda should be quieter utility rows;
- `Nieuw profiel` and `Scan profiel` remain clear actions but must not make the lower half of Home another equal-weight card grid.

The goal is fewer simultaneous rectangles and a clearer visual sentence.
Utilities and profile actions share one separator at their boundary. The
Compare feature keeps the people as its heading and names the visible action
in its supporting sentence: `Vergelijk overeenkomsten, bespreekpunten en grenzen.`

## Profile surfaces

### Profile read overview and inline topic editing

Owner-approved direction (2026-10-24): the person and their answers stay on one
Profile document. All five flat status controls show public counts and filter the
list directly below them. Four interest statuses form a compact reflowing grid,
with Harde grens on a full-width final row. `interests` query values restore that local selection;
reload and history retain the hero. Default to the first nonempty interest status,
and preserve an explicitly selected empty status with an honest empty state.
The dedicated status browser and three-item preview are superseded.

Every public hard boundary stays named in a separate quiet safety section,
regardless of the interest filter. Harde grens targets that section without a
second copy of the list. Keep this section after the interest list so a newly set
boundary cannot move the active interest editor. During that edit, the new boundary
is also named read-only in the safety section; explicit safety meaning takes
priority over temporary deduplication.

Use one consistent flat topic row for overview, catalogue categories, search and
custom topics. Names wrap, category headings remain editorial, and secondary
context stays attached to the named subject. The clean answer-list reference
supersedes per-item tinted rail cards on Profile. Use quiet dividers and explicit
status text with semantic marks, preserving the charcoal/rose visual world.

Own-profile rows open one inline editor at a time: row, description and visible
safety meaning, then the existing five flat answer choices. Optional agreements,
visibility and context belong in one Details disclosure. There are no topic steps,
modal or extra save flow. Comment editing, active-choice clearing and partial
immediate persistence preserve all other entry fields. The unused topic-edit sheet
is removed; questionnaire and Compare remain unchanged.

Freeze public list positions while a row is open, including after status changes
or clearing. Closing or deliberately changing a filter releases that position.
Privacy overrides pinning immediately: remove all public presentation and focus a
stable control. Private answers stay in a separate owner-only disclosure, with
neutral concealed rows; status, tags, curiosity and comments require explicit
individual reveal before editing. Shared/imported profiles have no answer-editing
controls and expose no private counts or context. Owners open the full catalogue
with one labelled Catalogus doorzoeken action beside Interesses & grenzen. The
questionnaire row contains its single guided action. Compact private reveal keeps
one focusable button and only animates the newly visible label. Hiding removes the
answer immediately, and Reduced Motion skips the reveal effect.

The bounded active editor and Details reuse DisclosureBody: 220ms grid, 190ms
opacity, immediate inert/aria-hidden and live Reduced Motion. Keep only the selected
editor's controls mounted, retaining them through rapid reversal. Focus stays on
the row trigger on open and returns there on close, or to the active filter when a
changed row leaves the list. Large category, status and private lists render
immediately, with no height tween or page choreography.

### Profile Hero

Locked direction for the upcoming redesign:

- the person comes first: avatar/photo, name, role/perspective and meaningful experience/context;
- remove thick pills for ordinary ownership/edit metadata such as `Eigen profiel` and `Profiel bewerken`;
- reduce badge clusters;
- trust/source metadata should be legible but quieter;
- FetLife/BDSMTest/contract/context integrations should not overpower the human identity;
- a private note should not automatically become another loud section card.

A profile should feel like a person with context, not a stack of metadata widgets.

### Profile Edit

Target structure:

1. **Identiteit**: photo/avatar, name/alias, explicit perspective/role, linked perspective when relevant;
2. **Vragenlijst**: interest areas and how the user continues filling the profile.

Keep the step indicator if it improves orientation. Keep photo copy concise. Avoid redundant helper paragraphs.

Do not invent a generic `Privacy & boundaries` section unless real editable settings justify it.

Do not use a tab-semantic segmented control for a choice that is not actually tab navigation. Use controls whose accessibility semantics match the decision.

## Settings and compact disclosures

Quick sheets retain their mobile placement and share a centered, bounded desktop
width. Every long dialog has one vertical scroll owner: SheetContent supplies it
unless the consumer already owns a fixed header and scroll body. Only the shared
drag handle starts dismissal; dragging or scrolling content must not dismiss it.
Keep action headings short and place unrestricted identity text in the scroll
body. Signature and time entry reuse the task Sheet's focus and viewport contract;
time changes still require explicit confirmation.

Bound task-dialog structural spacing independently of text enlargement. In short
landscape viewports, the complete header and footer actions must fit while the
single scroll body stays usable. Scene's editor toolbar joins normal document
flow when a short landscape viewport cannot support fixed controls.

Settings keeps the warm charcoal/rose utility surface: a fixed header and close,
one scroll body, full-height mobile geometry and a contained desktop panel. Titled
`surface` sheets use the existing editorial face at 28px with moderate weight;
quick and task sheets retain their own heading typography.

Four editorial 16px group headings establish hierarchy through space:
Kleurmodus, Gegevens, Beveiliging and KinkSync. The appearance choice has one
heading and its existing helper, rather than a duplicate icon row. Dividers belong
between related rows; repeated top/bottom rules and the redundant Geavanceerd
heading stay removed. The destructive action has its own quiet separator and
remains directly reachable by scrolling. All action descriptions remain intact.
Native theme radios keep at least 44px targets and a reserved check slot, so labels
do not move when selection changes. Their columns reflow with enlarged text
rather than shrinking labels or overflowing the mobile surface.

Read-only status and questionnaire explanations (topic info, safety and category)
use that same titled `surface`, near the safe top edge on phones and centered with
a contained width on desktop. Keep the title and 44px close outside the single
scroll body. Long titles wrap; no drag handle, drag gesture or repeated bottom
dismissal action belongs on these reading surfaces. Topic explanations share a
content composition as well as the shell: compact editorial subjects, semantic
header marks, readable prose and quieter labelled sections. One borderless
surface2 tint intentionally emphasizes the essence; supporting sections stay flat,
without nested summary cards. Profile reuses that prose and safety treatment with
its complete catalogue copy, and compact editorial category headings stay consistent
across overview, catalogue and custom topics. Status dots, factual copy,
aliases, safety meaning and the independent curiosity disclaimer stay intact.
Opening or dismissing an explanation preserves the underlying question and its
answer, privacy, curiosity and agreement state; category learning memory retains
its established behavior. At 320px with 200% text, actual grid tracks and flex
children must fit and wrap within the surface, rather than hiding overflow or
reducing text size.

The bounded disclosure moment follows Scene: persistent CSS grid 0fr/1fr at
220ms and opacity at 190ms, both with cubic-bezier(.16,1,.3,1). `DisclosureBody`
owns clipping and immediate `aria-hidden`/`inert`; padding lives inside its clipped
child so closed content has zero footprint. Content stays mounted through rapid
reversals, default-open content starts visible and live Reduced Motion removes
timed interpolation. Flat `Accordion` adds the native button, stable relationship
and quiet caret, without imposing a card.

Use this shared body only for Scene item details, Settings installation help,
consent-ledger technical explanation, quarantined-profile technical reason and
contract-version technical verification. Keep main consent/invalidity information
visible. Scene position projection remains separate; large Profile/catalogue/
Compare lists, ContractSection and the contract preamble retain their established
behavior. No page choreography, height measurement or animation-completion side
effects belong to this pattern.

## Compare and contract reading

Public unpaired hard limits stay named in an always-visible Compare safety
section, independent of result, category and discussed filters. Name the owner
and say that the other person has no visible answer; never imply that a private
answer exists. These rows do not enter paired comparison counts and do not repeat
inside the generic unpaired disclosure.

Contract uses the same A/B identity colours as Compare. Full aliases identify
the people; status text and StatusGlyph retain their separate semantic colours.
Topic rows are flat, with quiet dividers and stacked name/answer groups on phones,
expanding to two columns where space allows. Long aliases, topic names, ownership
and notes wrap without clipping, nowrap pills or a forced horizontal thread.
The editor uses whitespace and dividers for safewords, optional real names and
signatures rather than nested cards. Preamble disclosure, full directional labels,
notes/PDF meaning and the signing lifecycle remain unchanged.

## Motion

Motion must explain state or provide tactile feedback. It should be bounded and local.

On Profile surfaces, disclosure is the authored motion moment when the disclosed body is compact. For catalogue categories or profile stacks that can contain many rows, render the body immediately and animate only the trigger state/caret; do not tween height or fade a large list in from an empty surface. Press, selection and toggle feedback stay faster and quieter. Safety information never waits on animation, and page-load choreography is intentionally absent.

Reduced motion removes spatial travel while preserving immediate color/opacity feedback so state changes remain legible.

For ambient brand motion, preserve the existing doctrine from `memory.md`: slow cycles, shallow opacity/position changes, and no attention-seeking blink language.

No bounce or elastic motion merely to look polished.

## Light and dark themes

Both themes are first-class. Do not design in one mode and mechanically invert the other.

Use the semantic roles already defined in `app/design-role-tokens.css`; contrast must be measured on the actual tinted surface, not assumed from the raw token pair.

Never use low-contrast grey text on a coloured/tinted background because it looks "soft".

## Anti-patterns to catch during review

Fail the review when a change introduces any of these without a strong product reason:

- card-in-card structure;
- a bordered container for every row;
- multiple equally loud primary surfaces in one viewport;
- decorative pills for ordinary metadata;
- redundant counts, labels or helper copy that repeat visible information;
- generic purple-gradient SaaS styling detached from KinkSync tokens;
- hard-coded colours that bypass semantic roles;
- hiding essential context to make geometry cleaner;
- moving repeated controls between items;
- browser/PWA spacing that only works in one display mode;
- visual polish that silently changes consent or privacy semantics.

## Impeccable review workflow

Impeccable is the preferred supplementary design vocabulary when the skill/CLI is available. When it is not available, apply the same workflow manually.

For a meaningful UI branch:

1. **shape** before code: define the user task, hierarchy and what should become quieter/louder;
2. implement the smallest coherent surface change;
3. **critique** once against hierarchy, clarity, emotional fit and incumbent identity;
4. **audit** accessibility, responsive behaviour, overflow, contrast, touch targets and interaction semantics;
5. use **distill** when the surface accumulated containers, copy or chrome;
6. use **polish** only as a bounded final pass, never as an open-ended loop.

The brief and KinkSync doctrine always win over generic Impeccable taste.

## Branch quality gate

For the active UI/UX programme, a branch is not a foundation merely because CI is green.

Before merge, explicitly review:

- scope: one coherent problem;
- UX: genuinely better, not merely different;
- visual geometry on relevant mobile sizes and browser/PWA states;
- semantics and behaviour unchanged unless intentionally specified;
- accessibility and contrast;
- code quality, especially selector hacks and duplicated chrome;
- regression surface and existing tests;
- diff against the current `dev`;
- CI and available rehearsal screenshots.

If the result is only "mostly good", fix or discard it. Do not make the next branch inherit a compromised foundation.
