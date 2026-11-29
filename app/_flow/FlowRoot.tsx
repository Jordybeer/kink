"use client";

import { useState } from "react";
import { SlidersHorizontal } from "@phosphor-icons/react";
import Sheet from "@/components/Sheet";
import { useTheme } from "@/components/ThemeProvider";
import Discovery from "./Discovery";
import "./root.css";

export default function FlowRoot() {
  const {resolvedTheme:theme,setPreference}=useTheme();
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [revision,setRevision]=useState(0);
  return (
    <main className="flow-root journey-page--open" data-flow-root>
      <div className="journey-world" data-discovery="true" data-preview-theme={theme}>
        <header className="flow-root-header">
          <nav aria-label="Flow" data-top-nav-variant="content">
            <div aria-hidden="true"/>
            <span>Ontdek jezelf</span>
            <button type="button" className="focus-ring" aria-label="Proefinstellingen" aria-haspopup="dialog" onClick={()=>setSettingsOpen(true)}><SlidersHorizontal size={20} aria-hidden="true"/></button>
          </nav>
        </header>
        <Discovery key={revision} theme={theme} paused={settingsOpen}/>
        <Sheet open={settingsOpen} onClose={()=>setSettingsOpen(false)} title="Proefinstellingen" variant="surface" contentSized scrollable previewTheme={theme}>
          <div className="space-y-4 pb-5">
            <div className="flow-root-theme-options" role="group" aria-label="Thema">
              <button type="button" aria-pressed={theme==="light"} onClick={()=>setPreference("light")}>Licht</button>
              <button type="button" aria-pressed={theme==="dark"} onClick={()=>setPreference("dark")}>Donker</button>
            </div>
            <button type="button" className="min-h-11 w-full text-sm" onClick={()=>{setSettingsOpen(false);setRevision(n=>n+1);}}>Opnieuw beginnen</button>
          </div>
        </Sheet>
      </div>
    </main>
  );
}
