import { describe, expect, it } from "vitest";
import { KINKS } from "@/lib/kinks";
import { derivePendingExpansionProbes } from "@/lib/questionnaireEngine";
import { followUpPhraseFor } from "@/lib/questionnaireEmphasis";
import { QUESTIONNAIRE_CANONICAL_PROBE_TARGETS } from "@/lib/questionnaireMetadata";
import { getQuestionnairePresentation } from "@/lib/questionnairePresentation";
import { STATUS_ORDER } from "@/lib/statusLabels";

describe("follow-up tree", () => {
  for (const [source, target] of Object.entries(QUESTIONNAIRE_CANONICAL_PROBE_TARGETS)) {
    it(`${source} opens only ${target} and has a short editorial cue`, () => {
      for (const status of STATUS_ORDER) {
        const probes = derivePendingExpansionProbes(KINKS, { [source]: { status, comment: "" } });
        expect(probes.map(p => p.targetKinkId)).toEqual(status === "yes" || status === "willing" ? [target] : []);
      }
      const { essence } = getQuestionnairePresentation(KINKS.find(kink => kink.id === target)!);
      const phrase = followUpPhraseFor(target, essence);
      expect(phrase).toBeTruthy();
      expect(phrase!.split(" ").length).toBeLessThanOrEqual(4);
      expect(essence).not.toMatch(/\(bijv\.$/);
    });
  }

  it("omits emphasis for unreviewed, changed or whole-sentence copy", () => {
    expect(followUpPhraseFor("unknown", "Vaste titels zoals …")).toBeUndefined();
    expect(followUpPhraseFor("titels_aanspreekvormen", "Vaste titels.")).toBeUndefined();
    expect(followUpPhraseFor("titels_aanspreekvormen", "Vaste titelsuffixen")).toBeUndefined();
    expect(followUpPhraseFor("titels_aanspreekvormen", "Andere woorden")).toBeUndefined();
  });
});
