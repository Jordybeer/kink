"use client";

import { createContext, useContext, useState, useRef, useMemo, type ReactNode, type Dispatch, type SetStateAction, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowsClockwise, SlidersHorizontal, CaretDown } from "@phosphor-icons/react";
import PageShell from "@/components/PageShell";
import Sheet from "@/components/Sheet";
import { useTheme } from "@/components/ThemeProvider";
import { useTopNavActions, type TopNavAction } from "@/components/nav/TopNavContext";
import type { QuestionId, Status } from "./fixtures";
import type { ConversationSession } from "./conversationSession";
import { initialRelationship, type RelationshipSession } from "./relationshipSession";
import type { IdentityOrigin } from "./RelationshipStudy";
import { initialTogether, type TogetherSession } from "./togetherSession";

type World = "control" | "botanical" | "velvet";
type Theme = "light" | "dark";
type AnswerLayout = "cards" | "rows";
type Material = "recessed" | "raised" | "dynamic";
type Answer = { words?: string; status: Status | null; private: boolean; curious: boolean };
// The active document owns interrupted drafts across a lock/unlock remount.
const draftsByDocument = new WeakMap<Document, Map<string, string>>();
export function topicDrafts() {
  let drafts = draftsByDocument.get(document);
  if (!drafts) {
    drafts = new Map<string, string>();
    draftsByDocument.set(document, drafts);
  }
  return drafts;
}

const EMPTY: Answer = { status: null, private: false, curious: false };
type JourneyContext = {
  world: World; theme: Theme; material: Material; discoverySettings: boolean;
  index: number; setIndex: (i: number) => void;
  answers: Partial<Record<QuestionId, Answer>>;
  updateAnswer: (id: QuestionId, patch: Partial<Answer>) => void;
  discussed: boolean; setDiscussed: (v: boolean) => void;
  note: string; setNote: (v: string) => void;
  remembered: boolean; setRemembered: (v: boolean) => void;
  resetVersion: number;
  together: TogetherSession;
  setTogether: Dispatch<SetStateAction<TogetherSession>>;
  relationship: RelationshipSession;
  setRelationship: Dispatch<SetStateAction<RelationshipSession>>;
  identityOrigin: RefObject<IdentityOrigin | null>;
  conversation: ConversationSession | null;
  setConversation: Dispatch<SetStateAction<ConversationSession | null>>;
};
const Context = createContext<JourneyContext | null>(null);
export function useJourney() {
  const value = useContext(Context);
  if (!value) throw new Error("Journey provider ontbreekt");
  return value;
}
const ROUTES = [
  { path: "/hotter/journey/self/conversation", label: "Jezelf" },
  { path: "/hotter/journey/connection/people", label: "Elkaar" },
  { path: "/hotter/journey/together/atelier", label: "Samen" },
] as const;
const NO_ACTIONS: TopNavAction[] = [];
const FLOW = process.env.NEXT_PUBLIC_FLOW_PREVIEW === "1";

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  return <div className="journey-choice" role="group" aria-label={label}>
    {options.map(option => <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>{option.label}</button>)}
  </div>;
}

export default function JourneyProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [world, setWorld] = useState<World>("botanical");
  const [studioTheme, setStudioTheme] = useState<Theme>("light");
  const appTheme = useTheme();
  const theme = FLOW ? appTheme.resolvedTheme : studioTheme;
  const setTheme = FLOW ? appTheme.setPreference : setStudioTheme;
  const [material, setMaterial] = useState<Material>("dynamic");
  const [answerLayout, setAnswerLayout] = useState<AnswerLayout>("cards");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, Answer>>>({});
  const [discussed, setDiscussed] = useState(true);
  const [note, setNote] = useState("");
  const [remembered, setRemembered] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const [conversation, setConversation] = useState<ConversationSession | null>(null);
  const [relationship, setRelationship] = useState(initialRelationship);
  const identityOrigin = useRef<IdentityOrigin | null>(null);
  const [together,setTogether] = useState(initialTogether);
  const isDiscovery = pathname === "/hotter/journey/self/discovery";
  const onSelf = pathname === "/hotter/journey/self" || pathname === ROUTES[0].path || isDiscovery;
  const isIndex = pathname === "/hotter/journey";
  const isStudy = ["/hotter/journey/self", "/hotter/journey/connection", "/hotter/journey/together"].includes(pathname);
  const surface = isIndex ? "studio" : isStudy ? "study" : "experience";
  // Reuse the original 9acd0ef composition in the flagship Flow journey; the
  // later experimental Discovery keeps its own reading geometry.
  const originalFrame = FLOW && !isDiscovery;
  const labRef = useRef<HTMLDetailsElement>(null);
  const [discoverySettings,setDiscoverySettings] = useState(false);
  const [discoveryResetVersion, setDiscoveryResetVersion] = useState(0);
  const actions = useMemo<TopNavAction[]>(() => surface === "experience" && !originalFrame ? [{
    id: "journey-preview-settings",
    label: "Proefinstellingen",
    icon: <SlidersHorizontal size={20} aria-hidden="true" />,
    onClick: () => {
      if (isDiscovery) { setDiscoverySettings(true); return; }
      const details = labRef.current;
      if (!details) return;
      details.open = true;
      details.querySelector("summary")?.focus({ preventScroll: true });
      details.scrollIntoView({ block: "start", behavior: "instant" });
    },
  }] : NO_ACTIONS, [surface,isDiscovery,originalFrame]);
  const title = originalFrame || isIndex ? "Ontdekkingsstudio" : onSelf ? "Ontdek jezelf · Proef" :
    pathname.startsWith("/hotter/journey/connection") ? "Ontdek elkaar · Proef" : "Creëer samen · Proef";
  const backHref = isIndex ? "/hotter" :
    pathname.startsWith("/hotter/journey/connection/people/") ? ROUTES[1].path :
    pathname.startsWith("/hotter/journey/together/atelier/") ? ROUTES[2].path : "/hotter/journey";
  useTopNavActions(actions, title, backHref);

  function updateAnswer(id: QuestionId, patch: Partial<Answer>) {
    setAnswers(prev => ({ ...prev, [id]: { ...(prev[id] ?? EMPTY), ...patch } }));
  }
  function reset() {
    draftsByDocument.delete(document);
    setIndex(0); setAnswers({}); setDiscussed(true); setNote(""); setRemembered(false); setConversation(null); setRelationship(initialRelationship()); identityOrigin.current = null; setTogether(initialTogether());
    setResetVersion(v => v + 1);
  }
  const lab = (
    <header className="journey-lab">
          <div className="journey-labline">
            <Link href="/hotter/journey" className="journey-wordmark">KinkSync <span>studio</span></Link>
            <span className="journey-sample">Fictieve gegevens</span>
          </div>
          <details className="journey-labdetails" ref={labRef}>
            <summary><SlidersHorizontal size={17} aria-hidden="true" /> <span>Proefinstellingen <small>{isDiscovery ? "Botanisch" : world === "control" ? "Huidig" : world === "botanical" ? "Botanisch" : "Velvet"} · {theme === "light" ? "Licht" : "Donker"}</small></span> <CaretDown size={15} aria-hidden="true" /></summary>
            <div className="journey-labsettings">
              {!isDiscovery && <Choice<World> label="Kleurwereld" value={world} onChange={setWorld} options={[{value:"control",label:"Huidig"},{value:"botanical",label:"Botanisch"},{value:"velvet",label:"Velvet"}]} />}
              <Choice<Theme> label="Thema" value={theme} onChange={setTheme} options={[{value:"light",label:"Licht"},{value:"dark",label:"Donker"}]} />
              {pathname === "/hotter/journey/self" && <Choice<AnswerLayout> label="Antwoordweergave" value={answerLayout} onChange={setAnswerLayout} options={[{ value: "cards", label: "Kaarten" }, { value: "rows", label: "Lijst" }]} />}
              {onSelf && !isDiscovery && <Choice<Material> label="Materiaal" value={material} onChange={setMaterial} options={[{value:"recessed",label:"Ingedrukt"},{value:"raised",label:"Verheven"},{value:"dynamic",label:"Dynamisch"}]} />}
            </div>
          </details>
          {!isDiscovery && !(FLOW && isIndex) && <nav className="journey-nav" aria-label="Ervaringen">
            {ROUTES.map(route => <Link key={route.path} href={route.path} aria-current={pathname === route.path || (route.label === "Jezelf" && onSelf) || (route.label === "Elkaar" && pathname.startsWith("/hotter/journey/connection")) || (route.label === "Samen" && pathname.startsWith("/hotter/journey/together")) ? "page" : undefined}>{route.label}</Link>)}
          </nav>}
        </header>
  );
  return <Context.Provider value={{ world, theme, material, discoverySettings, index, setIndex, answers, updateAnswer, discussed, setDiscussed, note, setNote, remembered, setRemembered, resetVersion, conversation, setConversation, relationship, setRelationship, identityOrigin, together, setTogether }}>
    <PageShell width="5xl" flush={!isIndex && !originalFrame} className={isIndex || originalFrame ? "journey-page" : "journey-page journey-page--open"}>
      <div className="journey-world" data-journey-surface={surface} data-flow-journey={FLOW ? "true" : undefined} data-discovery={isDiscovery?"true":undefined} data-preview-theme={theme} data-world={isDiscovery?"control":world} data-material={material} data-answer-layout={answerLayout}>
        {(surface !== "experience" || originalFrame) && lab}

        <div key={isDiscovery ? `discovery:${resetVersion}:${discoveryResetVersion}` : `journey:${resetVersion}`} className="journey-content">{children}</div>
        {surface === "experience" && !isDiscovery && !originalFrame && lab}
        {isDiscovery && FLOW && <nav className="journey-nav journey-discovery-nav" aria-label="Ervaringen">{ROUTES.map(route => <Link key={route.path} href={route.path} aria-current={route.label === "Jezelf" ? "page" : undefined}>{route.label}</Link>)}</nav>}
        {isDiscovery && <Sheet open={discoverySettings} onClose={()=>setDiscoverySettings(false)} title="Proefinstellingen" variant="surface" contentSized scrollable previewTheme={theme}>
          <div className="space-y-3 pb-5"><Choice<Theme> label="Thema" value={theme} onChange={setTheme} options={[{value:"light",label:"Licht"},{value:"dark",label:"Donker"}]} />
          <button type="button" className="min-h-11 w-full text-sm" onClick={()=>{setDiscoverySettings(false);setDiscoveryResetVersion(v=>v+1);}}>Opnieuw beginnen</button>
          <Link className="flex min-h-11 items-center text-sm" href="/hotter/journey/self/conversation" onClick={()=>setDiscoverySettings(false)}>Terug naar Ontdek jezelf</Link></div>
        </Sheet>}
        {(!isDiscovery || FLOW) && <footer className="journey-footer">
          <p>Fictieve gegevens. Keuzes blijven in dit bezoek; voorbeeldprofielen staan los van je eigen gegevens.</p>
          <div><button type="button" onClick={isDiscovery ? ()=>setDiscoveryResetVersion(v=>v+1) : reset}><ArrowsClockwise size={16} aria-hidden="true" /> Opnieuw proberen</button><Link className="journey-home" href="/hotter/journey">Studio-overzicht</Link>{FLOW ? (!isDiscovery && <Link href="/hotter/journey/self/discovery">Nieuwe ontdekkingsproef</Link>) : <><Link href="/hotter">Materialenstudio</Link><Link href="/hot">Bewegingsstudio</Link></>}</div>
        </footer>}
      </div>
    </PageShell>
  </Context.Provider>;
}
