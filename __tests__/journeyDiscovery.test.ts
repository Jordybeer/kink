import { describe,expect,it } from "vitest";
import { activePath,back,bridgeText,choose,depthTarget,enterDepth,finishWords,initial,isReachable,jump,node,recordAnswer,skip,statuses,toggleFlag,topics,visibleOffer } from "../app/hotter/journey/self/discovery/model";

describe("discovery, one action per root",()=>{
  for(const status of statuses)it("covers roots without forced depth: "+status,()=>{
    let s=initial();
    for(let i=0;i<topics.length;i++){
      const n=node(s.current)!;
      expect(n.kind).toBe("status");
      const source=n.topic;
      s=choose(s,n.id,status);
      expect(s.answers[n.id]).toBe(status);
      expect(s.current==="overview"||node(s.current)?.kind==="status").toBe(true);
      expect(visibleOffer(s)).toBe(status==="hard_no"?null:source);
    }
    expect(s.current).toBe("overview");
    expect(Object.keys(s.answers)).toHaveLength(topics.length);
  });
  it("uses the existing canonical connection without filling the target",()=>{
    const s=choose(initial(),"lead:status","yes");
    expect(s.current).toBe("titles:status");
    expect(s.answers["titles:status"]).toBeUndefined();
    expect(bridgeText(s)).toBeTruthy();
    expect(bridgeText(toggleFlag(s,"lead","Privé"))).toBeNull();
    expect(visibleOffer(toggleFlag(s,"lead","Privé"))).toBeNull();
  });
  it("lets a user explicitly follow a thread and connect independent topics",()=>{
    let s=choose(initial(),"lead:status","yes");
    s=enterDepth(s,"lead");
    expect(s.current).toBe("lead:role");
    s=choose(s,s.current,"both");
    expect(s.current).toBe("lead:context-both");
    s=choose(s,s.current,"agreement");
    expect(s.current).toBe("lead:words");
    s=finishWords(s,s.current,"Mijn woorden");
    expect(s.current).toBe("care:status");
    expect(bridgeText(s)).toBeTruthy();
    expect(s.answers["care:status"]).toBeUndefined();
    expect(s.notes["lead:words"]).toBe("Mijn woorden");
    expect(depthTarget(s,"lead")).toBeNull();
    const changed=choose(jump(s,"lead:status"),"lead:status","hard_no");
    expect(activePath(changed,"lead")).toEqual(["lead:status"]);
    expect(depthTarget(changed,"lead")).toBeNull();
    let b=changed;for(let i=0;i<changed.history.length;i++){b=back(b);expect(isReachable(b,b.current)).toBe(true);}
  });
  it("can resume a deferred root from overview; no repeated skip loop",()=>{
    let s=initial();for(let i=0;i<topics.length;i++)s=skip(s);
    expect(s.current).toBe("overview");expect(s.answers).toEqual({});
    s=choose(jump(s,"lead:status"),"lead:status","maybe");
    expect(s.deferred).not.toContain("lead");
    expect(s.current).toBe("overview");
    expect(enterDepth(s,"lead").current).toBe("lead:maybe");
  });
  it("ignores stale answers and records before movement",()=>{
    const s=initial();
    expect(choose(s,"care:status","yes")).toBe(s);
    expect(choose(s,s.current,"invalid")).toBe(s);
    expect(recordAnswer(s,s.current,"maybe").current).toBe(s.current);
  });
});

describe("explicit corrections invalidate only dependent choices",()=>{
  function answeredLead(){
    let s=choose(initial(),"lead:status","yes");
    s=enterDepth(s,"lead");
    s=choose(s,s.current,"both");
    s=choose(s,s.current,"agreement");
    return finishWords(s,s.current,"Mijn woorden");
  }
  it("does not revive a former role or relation after reopening a hard boundary",()=>{
    const s=answeredLead();
    const changed=choose(jump(s,"lead:status"),"lead:status","hard_no");
    const reopened=choose(jump(changed,"lead:status"),"lead:status","yes");
    expect(depthTarget(reopened,"lead")).toBe("lead:role");
    expect(reopened.answers["lead:context-both"]).toBeUndefined();
    expect(reopened.current).toBe("titles:status");
    expect(reopened.notes["lead:words"]).toBe("Mijn woorden");
    expect(reopened.history).not.toContain("lead:context-both");
  });
  it("asks the role-specific context again after switching roles twice",()=>{
    let s=back(back(back(answeredLead())));
    expect(s.current).toBe("lead:role");
    s=choose(s,"lead:role","lead");
    expect(s.current).toBe("lead:context-lead");
    expect(s.answers["lead:context-both"]).toBeUndefined();
    s=choose(back(s),"lead:role","both");
    expect(s.current).toBe("lead:context-both");
    expect(s.answers[s.current]).toBeUndefined();
  });
  it("preserves explicit choices on the same path and unrelated subjects",()=>{
    const s=answeredLead();
    for(const status of ["yes","willing"]){
      const updated=choose(jump(s,"lead:status"),"lead:status",status);
      expect(updated.answers["lead:context-both"]).toBe("agreement");
    }
    const independent=choose(jump(s,"cuffs:status"),"cuffs:status","maybe");
    const changed=choose(jump(independent,"lead:status"),"lead:status","hard_no");
    expect(changed.answers["cuffs:status"]).toBe("maybe");
  });
});
