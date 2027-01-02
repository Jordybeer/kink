import { KINKS } from "@/lib/kinks";
import { positiveQuestionnaireStatus, rankQuestionnaireQueueItems, type QuestionnaireQueueItem } from "@/lib/questionnaireEngine";
import { isQuestionnaireKinkEligibleForPerspective } from "@/lib/questionnaireEligibility";
import { QUESTIONNAIRE_CORE_ANCHOR_IDS, QUESTIONNAIRE_COVERAGE_ANCHOR_IDS, questionnaireCanonicalProbeTarget } from "@/lib/questionnaireMetadata";
import type { Kink, Profile, ProfilePerspective, QuestionnaireInterest } from "@/types";
import {
  buildQuestionnaireCoveragePlan,
  type QuestionnaireCoverage,
  type QuestionnaireCoveragePlan,
  type QuestionnaireRuntime,
} from "@/lib/questionnaire";

/**
 * Dynamic's first round uses the maintained broad coverage contract. A response
 * never predicts or fills another kink; positive answers may only open the
 * existing explicit local follow-up registered by the questionnaire engine.
 */
export const QUESTIONNAIRE_FIRST_ROUND_ANCHOR_IDS = QUESTIONNAIRE_COVERAGE_ANCHOR_IDS;

export interface DynamicFirstRound {
  plan: QuestionnaireCoveragePlan;
  coverage: QuestionnaireCoverage;
  queue: QuestionnaireQueueItem[];
  visibleKinks: Kink[];
  optional: Kink[];
  complete: boolean;
}

function questionnairePerspective(profile: Profile): ProfilePerspective | undefined {
  if (profile.perspective) return profile.perspective;
  const role = profile.role.trim().toLowerCase();
  return role === "dominant" || role === "submissive" ? role : undefined;
}

export function buildQuestionnaireFirstRoundPlan(
  interests: readonly QuestionnaireInterest[],
  perspective?: ProfilePerspective,
): QuestionnaireCoveragePlan {
  return buildQuestionnaireCoveragePlan(interests, perspective);
}

// These change the sense, setting or activity, or pick a very specific
// example. Offer them by name after coverage instead of assuming interest.
const optionalTargets = new Set([
  "kniekousen_fetish", "voetgeur", "panty_sniffing", "aftercare_journaling",
  "sound_deprivation_give", "sound_deprivation_receive", "remote_toy_publiek",
  "strafregels_schrijven", "petplay_harnas", "diaper_wetting", "urine_intiem",
  "deep_throat_give", "deep_throat_receive", "anal_sex_give", "anal_sex_receive",
  "creampie", "mutual_masturbation",
]);

export function getDynamicFirstRound(
  profile: Profile,
  runtime: QuestionnaireRuntime,
): DynamicFirstRound {
  const perspective = questionnairePerspective(profile);
  const interests = profile.questionnaireSetup?.interests ?? [];
  const plan = buildQuestionnaireFirstRoundPlan(interests, perspective);
  const anchorIds = new Set(plan.anchorIds);
  const interestIds = new Set(plan.interestAnchorIds);
  const coreIds = new Set<string>(QUESTIONNAIRE_CORE_ANCHOR_IDS);

  const answered = plan.anchorIds.filter((kinkId) => profile.entries[kinkId]?.status != null).length;
  const total = plan.anchorIds.length;
  const coverage: QuestionnaireCoverage = {
    answered,
    total,
    percent: total === 0 ? 100 : Math.round((answered / total) * 100),
    complete: answered === total,
  };

  // A follow-up can open its own next question after it receives a positive
  // answer. Start at this round's anchors so unrelated profile history stays out.
  const positiveSources = new Set<string>();
  for (const anchorId of anchorIds) {
    let sourceId: string | undefined = anchorId;
    while (sourceId && !positiveSources.has(sourceId)
      && isQuestionnaireKinkEligibleForPerspective(sourceId, perspective)
      && positiveQuestionnaireStatus(profile.entries[sourceId]?.status ?? null)) {
      positiveSources.add(sourceId);
      sourceId = questionnaireCanonicalProbeTarget(sourceId);
    }
  }
  const optionalIds = new Set<string>();
  const pendingProbes = runtime.pendingProbes.flatMap((probe) => {
    const reasons = probe.reasons.filter((reason) => positiveSources.has(reason.sourceKinkId));
    const target = probe.targetKinkId;
    if (!anchorIds.has(target) && optionalTargets.has(target)) {
      // A suggestion can itself disclose a private response. Never surface it
      // from private evidence, or when the other relevant topic is a limit.
      const scent = profile.entries.geur_scent_fetish;
      const blocked = (target === "voetgeur" && scent?.status === "hard_no")
        || (target === "panty_sniffing" && profile.entries.lingerie?.status === "hard_no")
        || (target === "remote_toy_publiek" && profile.entries.public_play?.status === "hard_no");
      if (!blocked &&
        reasons.some(reason => !profile.entries[reason.sourceKinkId]?.privateResponse)) {
        optionalIds.add(target);
      }
      return [];
    }
    return reasons.length ? [{ ...probe, reasons }] : [];
  });
  const probeByTarget = new Map(pendingProbes.map((probe) => [probe.targetKinkId, probe]));
  const eligibleIds = new Set<string>();

  for (const kinkId of plan.anchorIds) {
    if (profile.entries[kinkId]?.status == null) eligibleIds.add(kinkId);
  }
  for (const probe of pendingProbes) eligibleIds.add(probe.targetKinkId);

  const items = KINKS
    .filter((kink) => eligibleIds.has(kink.id) && profile.entries[kink.id]?.status == null)
    .map((kink): QuestionnaireQueueItem => {
      const probe = probeByTarget.get(kink.id);
      return {
        kink,
        lane: coreIds.has(kink.id)
          ? "core"
          : interestIds.has(kink.id)
            ? "interest"
            : probe
              ? "expansion"
              : "coverage",
        isProbe: !!probe,
        coversAnchor: anchorIds.has(kink.id),
        reasons: probe?.reasons ?? [],
      };
    });

  const visibleIds = new Set([...plan.anchorIds, ...pendingProbes.map((probe) => probe.targetKinkId)]);
  const visibleKinks = KINKS.filter((kink) =>
    visibleIds.has(kink.id) || profile.entries[kink.id]?.status != null,
  );

  return {
    plan,
    coverage,
    queue: rankQuestionnaireQueueItems(items, KINKS, profile.entries),
    visibleKinks,
    optional: KINKS.filter(kink => optionalIds.has(kink.id)),
    complete: coverage.complete && pendingProbes.length === 0,
  };
}
