// Short, reviewed fragments of the explanation. Never guess from the title,
// a role, or the user's answer. The folio demo has its own wording for titles.
const phrases: Readonly<Record<string, readonly string[]>> = {
  titels_aanspreekvormen: ["afgesproken titels", "Vaste titels"],
  aftercare_cleanup: ["praktische vorm van nazorg"],
  aftercare_journaling: ["Schrijven of reflecteren"],
  anticipation_suspense: ["bewust wachten"],
  strafregels_schrijven: ["uitschrijven"],
  diensttraining: ["persoonlijke service"],
  kniekousen_fetish: ["kniekousen"],
  voetgeur: ["ruiken aan voeten"],
  deep_throat_give: ["deep throat"],
  deep_throat_receive: ["deep throat"],
  spanking_implement_give: ["afgesproken slagwerktuig"],
  spanking_implement_receive: ["afgesproken slagwerktuig"],
  shibari_give: ["Japanse touwtechnieken"],
  shibari_receive: ["Japanse touwtechnieken"],
  leather_cuffs_give: ["leren pols- of enkelmanchetten"],
  leather_cuffs_receive: ["leren pols- of enkelmanchetten"],
  rituelen_protocols: ["dagelijkse protocollen"],
  orgasm_denial: ["zonder ontlading"],
  being_watched: ["zelf geobserveerd"],
  watching_others: ["anderen observeren"],
  urine_intiem: ["rond de mond"],
  panty_sniffing: ["gedragen ondergoed"],
  petplay_harnas: ["dierlijk harnas"],
  sound_deprivation_give: ["tijdelijk beperken"],
  sound_deprivation_receive: ["tijdelijk minder horen"],
  public_play: ["publieke ruimtes"],
  remote_toy_publiek: ["openbare of gedeelde omgeving"],
  recording: ["video maken"],
  mutual_masturbation: ["ieder zichzelf aanraakt"],
  anal_sex_give: ["anaal penetreren"],
  anal_sex_receive: ["Anale penetratie ontvangen"],
  diaper_wetting: ["gedragen luier"],
  creampie: ["Inwendig ejaculeren"],
};

export function followUpPhraseFor(id: string, essence: string) {
  return phrases[id]?.find(phrase => {
    const start = essence.indexOf(phrase);
    const end = start + phrase.length;
    return start >= 0 && (start === 0 || /\s/.test(essence[start - 1]))
      && (end === essence.length || /[\s.,!?:;]/.test(essence[end]))
      && /\p{L}/u.test(essence.slice(0, start) + essence.slice(end));
  });
}
