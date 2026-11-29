/** Isolated, authored discovery graph. No production profile writes. */
import { questionnaireCanonicalProbeTarget } from "@/lib/questionnaireMetadata";

export const topics = [
  {
    "id": "lead",
    "label": "Machtsdynamiek",
    "title": "Spreekt een afgesproken machtsdynamiek je aan?",
    "hint": "Samen afspreken wie welke verantwoordelijkheid neemt.",
    "role": "Welke rol past bij jou?",
    "roles": [
      [
        "lead",
        "Ik neem graag de leiding"
      ],
      [
        "follow",
        "Ik volg graag"
      ],
      [
        "both",
        "Dat wisselt"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "contexts": [
      [
        "moment",
        "Alleen op afgesproken momenten"
      ],
      [
        "daily",
        "Ook in het dagelijks leven"
      ],
      [
        "depends",
        "Dat hangt af van de afspraken"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "context": "In welke setting past die dynamiek voor jou?",
    "maybe": "Waar hangt je interesse in een machtsdynamiek van af?",
    "conditions": [
      [
        "person",
        "Met wie ik dit bespreek"
      ],
      [
        "agreement",
        "De afspraken en grenzen"
      ],
      [
        "moment",
        "Het moment of de situatie"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "words": "Wat wil je hierover zelf verwoorden?"
  },
  {
    "id": "cuffs",
    "label": "Bondage · manchetten",
    "title": "Spreken leren manchetten je aan?",
    "hint": "Manchetten om de polsen of enkels.",
    "role": "Welke rol spreekt je daarbij aan?",
    "roles": [
      [
        "wear",
        "Zelf dragen"
      ],
      [
        "give",
        "De ander ze laten dragen"
      ],
      [
        "both",
        "Beide rollen"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "contexts": [
      [
        "agreement",
        "Alleen na duidelijke afspraken"
      ],
      [
        "familiar",
        "Alleen met een vertrouwd persoon"
      ],
      [
        "depends",
        "Dat hangt af van de situatie"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "context": "Welke context is voor jou belangrijk bij manchetten?",
    "maybe": "Waar hangt je interesse in manchetten van af?",
    "conditions": [
      [
        "person",
        "Met wie ik dit bespreek"
      ],
      [
        "agreement",
        "De afspraken en grenzen"
      ],
      [
        "comfort",
        "Hoe comfortabel ik me voel"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "words": "Wat zou je vooraf willen bespreken over manchetten?"
  },
  {
    "id": "care",
    "label": "Nazorg",
    "title": "Maak je graag bewust tijd voor nazorg?",
    "hint": "Aandacht voor elkaars behoeften na een intens moment.",
    "role": "Welke vorm van nazorg past bij jou?",
    "roles": [
      [
        "near",
        "Nabijheid"
      ],
      [
        "talk",
        "Samen praten"
      ],
      [
        "quiet",
        "Rust of tijd voor mezelf"
      ],
      [
        "variable",
        "Dat wisselt"
      ]
    ],
    "contexts": [
      [
        "before",
        "Vooraf bespreken wat nodig is"
      ],
      [
        "after",
        "Op het moment zelf afstemmen"
      ],
      [
        "both",
        "Allebei"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "context": "Wanneer wil je afstemmen wat je nodig hebt?",
    "maybe": "Waar hangt jouw behoefte aan nazorg van af?",
    "conditions": [
      [
        "energy",
        "Mijn energie op dat moment"
      ],
      [
        "experience",
        "Hoe ik het moment heb beleefd"
      ],
      [
        "person",
        "Met wie ik samen ben"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "words": "Wat zou je over jouw behoefte aan nazorg willen meegeven?"
  },
  {
    "id": "titles",
    "label": "Aanspreektitels",
    "title": "Spreken afgesproken aanspreektitels je aan?",
    "hint": "Een aanspreekvorm die je samen kiest, los van andere afspraken.",
    "role": "Hoe gebruik je zulke aanspreektitels het liefst?",
    "roles": [
      [
        "receive",
        "Ik word graag zo aangesproken"
      ],
      [
        "give",
        "Ik spreek de ander graag zo aan"
      ],
      [
        "both",
        "Allebei"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "contexts": [
      [
        "moment",
        "Op afgesproken momenten"
      ],
      [
        "daily",
        "Ook in het dagelijks leven"
      ],
      [
        "depends",
        "Dat hangt af van de titel"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "context": "Wanneer past een aanspreektitel voor jou?",
    "maybe": "Waar hangt je interesse in aanspreektitels van af?",
    "conditions": [
      [
        "title",
        "De gekozen aanspreektitel"
      ],
      [
        "person",
        "Met wie ik dit bespreek"
      ],
      [
        "context",
        "De situatie"
      ],
      [
        "unknown",
        "Dat weet ik nog niet"
      ]
    ],
    "words": "Welke aanspreekvormen of afspraken wil je in je eigen woorden beschrijven?"
  }
];
export const statuses = ["yes","willing","maybe","no","hard_no"];
export type State = { current:string; history:string[]; answers:Record<string,string>; notes:Record<string,string>; flags:Record<string,string[]>; deferred:string[]; offer:string|null; bridge:{source:string;target:string}|null };
export type Node = { id:string; topic:string; label:string; title:string; hint:string; kind:"status"|"choice"|"words"; options:string[][]; emphasis:string };

export function topicFor(id: string) { return topics.find(t=>t.id===id.split(":")[0]); }

export function initial(): State { return {current:"lead:status",history:[],answers:{},notes:{},flags:{},deferred:[],offer:null,bridge:null}; }

export function nextTopic(id: string): string { const i=topics.findIndex(t=>t.id===id.split(":")[0]); return i>=0&&topics[i+1]?topics[i+1].id+":status":"overview"; }

export function node(id: string): Node | null {
  const t=topicFor(id);
  if(!t)return null;
  const phase=id.split(":")[1]??"";
  const choice=phase.startsWith("context-")?phase.slice(8):"";
  if(choice){
    if(!t.roles.some(o=>o[0]===choice)||choice==="unknown")return null;
    const contextTitle=t.id==="lead"&&choice==="both"?"Wat bepaalt voor jou welke rol past?":t.id==="lead"&&choice==="lead"?"In welke setting neem je graag de leiding?":t.id==="lead"&&choice==="follow"?"In welke setting volg je graag?":t.id==="cuffs"&&choice==="wear"?"Wat wil je vooraf bespreken als je zelf manchetten draagt?":t.id==="cuffs"&&choice==="give"?"Wat wil je vooraf bespreken als de ander ze draagt?":t.id==="care"&&choice==="quiet"?"Wanneer wil je afspreken dat je rust nodig hebt?":t.id==="titles"&&choice==="receive"?"Wanneer word je graag met zo’n titel aangesproken?":t.id==="titles"&&choice==="give"?"Wanneer spreek je de ander graag met zo’n titel aan?":t.context;
    const options=t.id==="lead"&&choice==="both"?[["mood","Hoe ik me op dat moment voel"],["partner","Wat we samen willen"],["agreement","Wat we vooraf afspreken"],["unknown","Dat weet ik nog niet"]]:t.id==="cuffs"&&(choice==="wear"||choice==="give")?[["comfort","Comfort en persoonlijke grenzen"],["communication","Hoe we met elkaar communiceren"],["all","Meerdere zaken"],["unknown","Dat weet ik nog niet"]]:t.contexts;
    return {id,topic:t.id,label:t.label,title:contextTitle,hint:"Je kunt deze vraag overslaan.",kind:"choice",options,emphasis:["welke rol","de leiding","volg","zelf manchetten","de ander","rust","setting","context","afstemmen","titel","aanspreektitel"].find(part=>contextTitle.includes(part))??""};
  }
  switch(phase){
    case "status":return {id,topic:t.id,label:t.label,title:t.title,hint:t.hint,kind:"status",options:[],emphasis:""};
    case "role":return {id,topic:t.id,label:t.label,title:t.role,hint:"Je kunt deze vraag overslaan.",kind:"choice",options:t.roles,emphasis:t.id==="care"?"vorm van nazorg":t.id==="titles"?"aanspreektitels":"rol"};
    case "maybe":return {id,topic:t.id,label:t.label,title:t.maybe,hint:"Je hoeft je twijfel niet te verklaren.",kind:"choice",options:t.conditions,emphasis:t.id==="lead"?"machtsdynamiek":t.id==="cuffs"?"manchetten":t.id==="titles"?"aanspreektitels":"behoefte aan nazorg"};
    case "offer":return {id,topic:t.id,label:t.label,title:"Wat is voor jou belangrijk als je dit voor de ander doet?",hint:"Voor hen blijft je oorspronkelijke antwoord.",kind:"choice",options:[["agreement","Duidelijke afspraken"],["comfort","Mijn eigen comfort"],["depends","Dat hangt af van de situatie"],["unknown","Dat weet ik nog niet"]],emphasis:"voor de ander"};
    case "words":return {id,topic:t.id,label:t.label,title:t.words,hint:"Alleen wat jij zelf wilt opschrijven.",kind:"words",options:[],emphasis:""};
    default:return null;
  }
}

export function nextAfter(id: string, value: string, guided: boolean): string {
  const t=topicFor(id); if(!t)return "overview";
  const phase=id.split(":")[1]??"";
  if(phase==="status"){
    if(!guided||value==="hard_no")return nextTopic(id);
    return t.id+":"+(value==="maybe"?"maybe":value==="no"?"offer":"role");
  }
  if(value==="unknown")return nextTopic(id);
  if(phase==="role")return t.id+":context-"+value;
  if(phase.startsWith("context-")||phase==="maybe"||phase==="offer")return t.id+":words";
  return nextTopic(id);
}

export function activePath(state: State, topic: string): string[] {
  const root=topic+":status", status=state.answers[root];
  if(!statuses.includes(status)||status==="hard_no")return [root];
  const result=[root];
  let id=nextAfter(root,status,true);
  while(id.startsWith(topic+":")){
    const n=node(id); if(!n||result.includes(id))break;
    result.push(id);
    const val=state.answers[id];
    if(n.kind==="words"||!val||!n.options.some(o=>o[0]===val))break;
    id=nextAfter(id,val,true);
  }
  return result;
}

export function isReachable(state: State, id: string): boolean {
  if(id==="overview")return true;
  const n=node(id);
  return !!n&&(n.kind==="status"||activePath(state,n.topic).includes(id));
}

export function advance(state: State, id: string): State {
  if(!isReachable(state,id)||state.current===id)return state;
  return {...state,current:id,history:[...state.history,state.current]};
}

export function recordAnswer(state: State, id: string, value: string): State {
  if(state.current!==id||!isReachable(state,id))return state;
  const n=node(id);
  if(!n||n.kind==="words"||!(n.kind==="status"?statuses.includes(value):n.options.some(o=>o[0]===value)))return state;
  const answers={...state.answers,[id]:value};
  const previous=state.answers[id];
  let history=state.history;
  // Only a changed branch invalidates dependent choices. Repeating an
  // answer or moving between yes and willing keeps the same explicit path.
  // Free text and topic flags remain user-authored, independent context.
  if(previous!==undefined&&previous!==value&&nextAfter(id,previous,true)!==nextAfter(id,value,true)){
    const path=activePath(state,n.topic);
    const retained=new Set(path.slice(0,path.indexOf(id)+1));
    for(const key of Object.keys(answers)){
      if(key.startsWith(n.topic+":")&&!retained.has(key))delete answers[key];
    }
    history=history.filter(key=>!key.startsWith(n.topic+":")||retained.has(key));
  }
  return {...state,answers,history,deferred:n.kind==="status"?state.deferred.filter(t=>t!==n.topic):state.deferred};
}

/** A catalog relation is only a reason to ask; never a source of answers.
 * Broad, role-neutral cuffs and care are deliberately not mapped to directional
 * or physical-care catalog entries. */
const catalogIds: Record<string,string> = {lead:"dominance_submission",titles:"titels_aanspreekvormen"};
function isPrivate(state: State, topic: string): boolean {
  return (state.flags[topic]??[]).includes("Privé");
}
function remainingRoots(state: State, source: string): string[] {
  return topics.map(t=>t.id).filter(id=>id!==source&&!state.answers[id+":status"]&&!state.deferred.includes(id));
}
function moveToRoot(state: State, source: string, offer: string|null = null): State {
  const remaining=remainingRoots(state,source);
  const preference=state.answers[source+":status"];
  const canonical=(preference==="yes"||preference==="willing")&&!isPrivate(state,source)&&catalogIds[source]
    ? questionnaireCanonicalProbeTarget(catalogIds[source]) : undefined;
  const related=canonical?remaining.find(id=>catalogIds[id]===canonical):undefined;
  // A deliberately answered context question may also connect independent
  // subjects. No broad status or written note is interpreted as consent.
  const explicitContext=activePath(state,source).includes("lead:context-both")&&state.answers["lead:context-both"]==="agreement";
  const care=source==="lead"&&explicitContext&&!isPrivate(state,source)&&remaining.includes("care")&&(preference==="yes"||preference==="willing");
  const target=care?"care":related??remaining[0];
  const bridge=target&&(target===related||care)?{source,target}:null;
  return advance({...state,offer,bridge},target?target+":status":"overview");
}
/** Always record the root in one tap and continue. Depth is a separate choice. */
export function choose(state: State, id: string, value: string): State {
  const recorded=recordAnswer(state,id,value);
  if(recorded===state)return state;
  const n=node(id)!;
  if(n.kind==="status")return moveToRoot(recorded,n.topic,value==="hard_no"?null:n.topic);
  const next=nextAfter(id,value,true);
  return next.startsWith(n.topic+":")?advance({...recorded,offer:null,bridge:null},next):moveToRoot(recorded,n.topic);
}
export function depthTarget(state: State, topic: string): string|null {
  if(isPrivate(state,topic)&&state.current!==topic+":status")return null;
  const path=activePath(state,topic);
  const next=path.slice(1).find(id=>node(id)?.kind==="words"?!state.notes[id]:!state.answers[id]);
  return next??null;
}
export function enterDepth(state: State, topic: string): State {
  const target=depthTarget(state,topic);
  return target?advance({...state,offer:null,bridge:null},target):state;
}
export function visibleOffer(state: State): string|null {
  const topic=state.offer;
  return topic&&topic!==topicFor(state.current)?.id&&depthTarget(state,topic)?topic:null;
}
// Authored transition copy shared with the root reading-space reserve.
export const BRIDGE_COPY = {
  titles: "Een aanspreekvorm kan een aparte plaats hebben binnen een afgesproken dynamiek.",
  care: "Ook na een afgesproken moment kun je samen afstemmen wat ieder nodig heeft.",
} as const;

export function bridgeText(state: State): string|null {
  const bridge=state.bridge;
  if(!bridge||state.current!==bridge.target+":status"||isPrivate(state,bridge.source))return null;
  const preference=state.answers[bridge.source+":status"];
  if(preference!=="yes"&&preference!=="willing")return null;
  if(bridge.source==="lead"&&bridge.target==="titles")return BRIDGE_COPY.titles;
  if(bridge.source==="lead"&&bridge.target==="care"&&activePath(state,"lead").includes("lead:context-both")&&state.answers["lead:context-both"]==="agreement")return BRIDGE_COPY.care;
  return null;
}

export function skip(state: State): State {
  const n=node(state.current);
  if(!n)return state;
  const deferred=n.kind==="status"&&!state.answers[state.current]?[...new Set([...state.deferred,n.topic])]:state.deferred;
  // Skipping a depth invitation must not trigger another invitation.
  return moveToRoot({...state,deferred},n.topic);
}

export function back(state: State): State {
  for(let i=state.history.length-1;i>=0;i--){
    const target=state.history[i];
    if(target!==state.current&&isReachable(state,target))return {...state,current:target,history:state.history.slice(0,i),offer:null,bridge:null};
  }
  return state;
}

export function jump(state: State, id: string): State {
  if(id!=="overview"&&(!node(id)||!id.endsWith(":status")))return state;
  return advance({...state,offer:null,bridge:null},id);
}

export function saveWords(state: State, id: string, value: string): State {
  if(state.current!==id||!node(id)||!isReachable(state,id))return state;
  return {...state,notes:{...state.notes,[id]:value.trim()}};
}

export function finishWords(state: State, id: string, value: string): State {
  if(node(id)?.kind!=="words"||state.current!==id||!isReachable(state,id))return state;
  return moveToRoot(saveWords(state,id,value),topicFor(id)!.id);
}

export function toggleFlag(state: State, topic: string, flag: string): State {
  if(!topics.some(t=>t.id===topic)||!["Privé","Nieuwsgierig","Eerst vragen","Eerste keer"].includes(flag))return state;
  const old=state.flags[topic]??[];
  return {...state,flags:{...state.flags,[topic]:old.includes(flag)?old.filter(x=>x!==flag):[...old,flag]}};
}
