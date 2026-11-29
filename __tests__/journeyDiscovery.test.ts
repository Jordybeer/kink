import { describe, expect, it } from "vitest";
import { activePath, back, choose, finishWords, initial, isReachable, jump, nextTopic, node, recordAnswer, skip, statuses, topics } from "../app/hotter/journey/self/discovery/model";

describe("fictional discovery graph",()=>{
  for(const topic of topics) for(const status of statuses) it(topic.id+" "+status,()=>{
    const root=topic.id+":status";
    let s=choose(jump(initial(),root),root,status);
    expect(s.answers[root]).toBe(status);
    expect(back(s).current).toBe(root);
    if(status==="hard_no") expect(s.current).toBe(nextTopic(root));
    else expect(s.current.startsWith(topic.id+":")).toBe(true);
    let count=0;
    while(s.current.startsWith(topic.id+":")&&count++<5){
      const n=node(s.current)!;
      s=n.kind==="words"?finishWords(s,n.id,"Eigen woorden"):choose(s,n.id,n.options[0][0]);
    }
    expect(s.current).toBe(nextTopic(root));
    expect(s.answers[root]).toBe(status);
    const changed=choose(jump(s,root),root,"hard_no");
    expect(activePath(changed,topic.id)).toEqual([root]);
    expect(choose({...jump(initial(),root),guided:false},root,status).current).toBe(nextTopic(root));
  });
  it("does not accept stale or invalid answers",()=>{
    const s=initial();
    expect(choose(s,"care:status","yes")).toBe(s);
    expect(choose(s,s.current,"bad")).toBe(s);
    expect(skip(s).answers).toEqual({});
  });
});

describe("explicit contextual answers",()=>{
  it("chooses distinct role-specific followups and conceals obsolete paths",()=>{
    let s=choose(initial(),"lead:status","yes");
    s=choose(s,s.current,"both");
    expect(s.current).toBe("lead:context-both");
    expect(node(s.current)?.title).toBe("Wat bepaalt voor jou welke rol past?");
    s=choose(s,s.current,"mood");
    s=back(back(s));
    expect(s.current).toBe("lead:role");
    s=choose(s,s.current,"lead");
    expect(s.current).toBe("lead:context-lead");
    expect(activePath(s,"lead")).not.toContain("lead:context-both");
  });
  it("retains a selection before movement",()=>{
    const s=recordAnswer(initial(),"lead:status","maybe");
    expect(s.current).toBe("lead:status");
    expect(s.answers["lead:status"]).toBe("maybe");
    expect(choose(s,s.current,"maybe").current).toBe("lead:maybe");
  });
});

it("history cannot re-open depth after changing a root to a hard boundary",()=>{
  let s=choose(initial(),"lead:status","yes");
  s=choose(s,s.current,"both");
  s=choose(s,s.current,"mood");
  s=finishWords(s,s.current,"Private context");
  s=jump(s,"overview");
  s=choose(jump(s,"lead:status"),"lead:status","hard_no");
  for(let i=0;i<12;i++){
    s=back(s);
    expect(isReachable(s,s.current)).toBe(true);
    expect(s.current==="overview"||s.current==="lead:status"||s.current==="cuffs:status").toBe(true);
  }
});
