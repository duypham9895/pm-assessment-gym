import {
  deriveCheckoutMetrics,
  deriveDuplicateChargeMetrics,
  deriveRetryMetrics,
  formatPair,
  formatPercent,
  formatPercentagePoints,
} from "./math";
import type {
  CandidateCaseView,
  CaseId,
  CaseRun,
  CaseSpec,
  RevealPhase,
} from "./types";

const checkoutMetrics = deriveCheckoutMetrics();
const retryMetrics = deriveRetryMetrics();
const duplicateMetrics = deriveDuplicateChargeMetrics();

export const CASE_SPECS: readonly CaseSpec[] = [
  {
    id: "checkout-mix",
    version: 1,
    title: "Should we roll back checkout?",
    difficulty: "medium",
    skill: "root-cause analysis",
    briefSummary:
      "Yesterday’s checkout release shows payment success falling from 91% to 83%. Inspect the attempt breakdown, ask Engineering for missing context, defend a provisional call under challenge, and revise.",
    promptParagraphs: [
      "You own checkout for a shopping app. Yesterday, the team shipped a new checkout experience. The dashboard shows that the payment success rate fell from 91% to 83%. Engineering can roll back the release now. The incident lead wants your recommendation.",
    ],
    startingTable: {
      headers: [
        "Card type",
        "Before: successful / attempted",
        "After: successful / attempted",
      ],
      rows: [
        [
          "Saved card",
          formatPair(checkoutMetrics.before.saved),
          formatPair(checkoutMetrics.after.saved),
        ],
        [
          "Newly entered card",
          formatPair(checkoutMetrics.before.new),
          formatPair(checkoutMetrics.after.new),
        ],
        [
          "Total",
          formatPair(checkoutMetrics.before.total),
          formatPair(checkoutMetrics.after.total),
        ],
      ],
    },
    tableNote:
      "These are fictional data from two equal observation windows. Each row counts payment attempts, not unique shoppers. The dashboard is the only evidence you have so far.",
    taskHeading: "Your turn · 5-minute guide",
    taskQuestions: [
      "What changed? Show the numbers behind your explanation.",
      "What would you ask Engineering to check first? Explain how the result could change your recommendation.",
      "Give the incident lead a short update: what should the team do now, and what would trigger a different decision?",
    ],
    facts: [
      {
        id: "unit",
        question: "What counts as an attempt?",
        response:
          "Each payment submission counts once. There is no unique-shopper breakdown.",
      },
      {
        id: "release",
        question: "Was there a comparison group?",
        response:
          "Only before/after windows are available. There is no control group.",
      },
      {
        id: "eligibility",
        question: "Can we check saved-card visibility?",
        response:
          "Eligibility and whether the saved-card option was shown have not been joined to the payment data.",
      },
      {
        id: "segments",
        question: "Can we split by app version or device?",
        response:
          "No such breakdown has been provided. Describe what you would compare.",
      },
    ],
    hint: "Calculate each row’s rate, then its share of all attempts.",
    stances: [
      {
        id: "rollback",
        label: "Roll back now",
        defaultChallengeId: "rollback",
      },
      {
        id: "close",
        label: "Close the incident",
        defaultChallengeId: "close",
      },
      {
        id: "investigate",
        label: "Keep the incident open",
        defaultChallengeId: "investigate",
      },
    ],
    challenges: {
      rollback: "What would have to be true for a rollback to fix this?",
      close:
        "Both card types look fine on their own. Does that rule out a release problem?",
      investigate:
        "Which comparison could change your decision first, and what will you do while you wait?",
    },
    transferQuestion:
      "A marketplace’s overall conversion fell while mobile and desktop conversion each stayed flat. What would you inspect before blaming the redesign?",
    transferAnchor:
      "Look for changing device mix and whether the redesign or tracking itself changed the mix. No extra numbers needed.",
    rubric: {
      measurement: "Both segment rates, mix shift and attempt denominator",
      inference: "Arithmetic explanation ≠ release ruled out",
      decision: "Provisional action, eligible-user exposure check and trigger",
    },
    unsupportedLeap:
      "Claiming either that the release is harmless or that fewer unique shoppers succeeded based on attempt rates alone.",
    reasoningSteps: [
      `Saved card conversion stayed flat at ${formatPercent(checkoutMetrics.savedBeforeRate)} before and ${formatPercent(checkoutMetrics.savedAfterRate)} after (${formatPercentagePoints(checkoutMetrics.savedDeltaPp)}).`,
      `Newly entered card conversion also stayed flat at ${formatPercent(checkoutMetrics.newBeforeRate)} before and ${formatPercent(checkoutMetrics.newAfterRate)} after (${formatPercentagePoints(checkoutMetrics.newDeltaPp)}).`,
      `Attempt mix shifted sharply: newly entered cards rose from ${formatPercent(checkoutMetrics.newBeforeShare)} to ${formatPercent(checkoutMetrics.newAfterShare)} of attempts (${formatPercentagePoints(checkoutMetrics.newShareDeltaPp)}).`,
      `Because newly entered cards convert 20 percentage points lower than saved cards, aggregate success dropped from ${formatPercent(checkoutMetrics.combinedBeforeRate)} to ${formatPercent(checkoutMetrics.combinedAfterRate)} (${formatPercentagePoints(checkoutMetrics.combinedDeltaPp)}).`,
      "The mix shift explains the arithmetic, not why the mix changed. A UI regression could hide saved cards from eligible shoppers, and attempt counts do not equal unique customers.",
    ],
    defensibleAnswer:
      "I’d keep the incident open and pause any further rollout while checking exposure to the saved-card option among eligible users by version. The mix shift fully explains the aggregate fall, but the release may have caused that shift. If exposure dropped on the new version and the old path still works, I’d roll back the affected change and monitor recovery.",
    acceptableAlternatives:
      "A reversible rollback with a reasoned harm estimate is also defensible. A bare “rates are stable, close it” is not.",
  },
  {
    id: "payment-retry",
    version: 1,
    title: "Should we disable retries?",
    difficulty: "medium",
    skill: "metric definition and causal reasoning",
    briefSummary:
      "Automatic retries launched and dashboard success dropped from 90% to 80%. Operations wants to turn retries off today. Request definitions and counts before locking a recommendation.",
    promptParagraphs: [
      "Your team enabled automatic retries for failed card payments. The dashboard’s success rate fell from 90% to 80%. Operations wants to disable retries today. What do you recommend, and what would you check first?",
    ],
    facts: [
      {
        id: "definition",
        question: "How is dashboard success defined?",
        response:
          "Successful payment attempts divided by all attempts, including retries.",
      },
      {
        id: "windows",
        question: "Which orders are compared?",
        response:
          "Consecutive days; 1,000 distinct orders starting payment per day. Each is observed for 24 hours. No control group.",
      },
      {
        id: "before",
        question: "What were the baseline counts?",
        response:
          "1,000 initial attempts; 900 succeeded. No retries. 900 distinct orders were paid.",
      },
      {
        id: "after",
        question: "What happened after enablement?",
        response:
          "1,000 initial attempts; 900 succeeded. The remaining 100 orders generated 150 retries. 20 retries succeeded on 20 different orders. Retrying stops on a reported success.",
      },
      {
        id: "recon",
        question: "Do we know of duplicate debits?",
        response:
          "Reconciliation is not available. Duplicate debits have neither been confirmed nor ruled out.",
      },
      {
        id: "cost",
        question: "What are the cost and latency effects?",
        response:
          "No cost or latency measurements are available. Specify the comparison you need.",
      },
    ],
    hint: "How often can the same order appear in this dashboard?",
    stances: [
      {
        id: "disable",
        label: "Disable now",
        defaultChallengeId: "disable",
      },
      {
        id: "expand",
        label: "Expand rollout",
        defaultChallengeId: "expand_safe",
        whenAllFactsRevealed: {
          factIds: ["before", "after"],
          challengeId: "expand_counts_known",
        },
      },
      {
        id: "hold",
        label: "Hold scope and investigate",
        defaultChallengeId: "hold",
      },
    ],
    challenges: {
      disable:
        "What outcome would justify turning it off even if more orders were completed?",
      expand_safe:
        "What comparison would support a causal claim about the rollout?",
      expand_counts_known:
        "How do you know the 20 recovered orders are incremental?",
      hold: "What will you do while reconciliation is pending, and what would change your decision?",
    },
    transferQuestion:
      "After enabling OTP resends, success per code entry fell. What else should you measure?",
    transferAnchor:
      "Look for completed eligible login sessions divided by eligible login sessions started, using the same observation window. Do not equate an OTP entry with a session.",
    rubric: {
      measurement: "Attempt vs order, both post-change rates and comparable unit",
      inference: "Day comparison ≠ proven uplift; distinguish unknown risk",
      decision: "Rollout action, duplicate guardrail and stop/expand criterion",
    },
    unsupportedLeap:
      "Treating consecutive-day counts as proven causal uplift or assuming zero duplicate debits before reconciliation finishes.",
    reasoningSteps: [
      `One first attempt occurs per order. Baseline: ${retryMetrics.beforeSuccesses.toLocaleString("en-US")} / ${retryMetrics.beforeAttempts.toLocaleString("en-US")} = ${formatPercent(retryMetrics.beforePerAttemptRate)} for both attempts and distinct orders.`,
      `After enablement: ${retryMetrics.afterSuccesses.toLocaleString("en-US")} / ${retryMetrics.afterAttempts.toLocaleString("en-US")} = ${formatPercent(retryMetrics.afterPerAttemptRate)} per attempt (${formatPercentagePoints(retryMetrics.perAttemptDeltaPp)}).`,
      `Measured per distinct order over ${retryMetrics.observationHours} hours: ${retryMetrics.afterSuccesses.toLocaleString("en-US")} / ${retryMetrics.afterOrders.toLocaleString("en-US")} = ${formatPercent(retryMetrics.afterPerOrderRate)} (${formatPercentagePoints(retryMetrics.perOrderDeltaPp)}).`,
      "Twenty observed retry successes across consecutive days without a control group are not a causal estimate, and absent duplicate reports do not prove safe settlement.",
    ],
    defensibleAnswer:
      "Hold expansion. The dashboard measures attempts; completion per order rose from 90% to 92%, but these days are not a controlled comparison. Check duplicate debits, retry costs and time to payment. Pause the affected flow for confirmed retry-related harm. If safe, compare eligible orders with an appropriate holdout before scaling.",
    acceptableAlternatives:
      "Accept temporary suspension when the candidate explains why the risk exceeds the benefit and how to resume safely.",
  },
  {
    id: "duplicate-charge",
    version: 1,
    title: "Did we charge customers twice?",
    difficulty: "hard",
    skill: "incident management",
    briefSummary:
      "Support received 12 double-charge reports after a checkout update and Operations wants to refund all 12 immediately. Triage the reports, bound prevalence honestly, and manage live exposure.",
    promptParagraphs: [
      "Support received 12 reports of apparent double charges after a checkout update. Operations wants to refund all 12 immediately. You are the PM on call. What do you do first, and what do you tell customers?",
    ],
    facts: [
      {
        id: "scope",
        question: "What is the affected population?",
        response:
          "The window contains 10,000 completed orders. The 12 reports refer to 12 distinct orders in that window. No full reconciliation has finished.",
      },
      {
        id: "status",
        question: "What has been verified?",
        response:
          "Five orders have two settled debits for one purchase. Three have one settled debit and a pending authorization only. Four are unresolved.",
      },
      {
        id: "path",
        question: "Are the verified cases concentrated?",
        response:
          "All confirmed cases used the new checkout path. Exposure counts by path are unavailable. This does not establish the cause.",
      },
      {
        id: "previous",
        question: "Have remedies already been applied?",
        response:
          "No verified list of prior refunds or reversals is available yet. An authorized operations owner can check it.",
      },
      {
        id: "controls",
        question: "What can the team change now?",
        response:
          "Engineering can pause new traffic to the changed path while keeping the prior path available. Support can send a case-specific update.",
      },
    ],
    hint: "Which reports establish two final debits, and which only look that way?",
    stances: [
      {
        id: "all",
        label: "Refund all reports",
        defaultChallengeId: "all",
      },
      {
        id: "wait",
        label: "Wait for the full investigation",
        defaultChallengeId: "wait",
      },
      {
        id: "triage",
        label: "Contain and handle by status",
        defaultChallengeId: "triage",
      },
    ],
    challenges: {
      all: "What if some apparent charges never settle or were already reversed?",
      wait: "How do you limit new harm and support a customer whose duplicate debit is already verified?",
      triage:
        "What evidence is required before each remedy, and when would you reopen the changed path?",
    },
    transferQuestion:
      "Two shipping notifications appeared for one purchase. Does that establish two parcels were dispatched?",
    transferAnchor:
      "Look for order-level confirmation through distinct shipment IDs and physical handoff evidence rather than message counts alone.",
    rubric: {
      measurement:
        "Separate reports, settled duplicates, holds and unknowns; define denominator before quoting a rate",
      inference:
        "Concentration ≠ cause; distinguish verified minimum from final prevalence",
      decision:
        "Containment, remedy check, differentiated customer update and recovery evidence",
    },
    unsupportedLeap:
      "Concluding the new path caused the duplicates from case concentration without path exposure counts, quoting reported cases as final prevalence, or promising unverified refund timelines.",
    reasoningSteps: [
      `Reported orders break down as ${duplicateMetrics.confirmedDouble} confirmed double debits + ${duplicateMetrics.holdOnly} pending holds + ${duplicateMetrics.unresolved} unresolved = ${duplicateMetrics.categorizedTotal} distinct orders.`,
      `Against ${duplicateMetrics.completedOrders.toLocaleString("en-US")} completed orders: reports = ${formatPercent(duplicateMetrics.reportedOrderRate, 2)}; known confirmed duplicates = ${formatPercent(duplicateMetrics.confirmedLowerBoundRate, 2)}, which is a verified lower bound rather than final incident prevalence.`,
      "Without exposure denominators by checkout path, concentration in the new path cannot yield relative risk or prove causation.",
      "Containment (pausing traffic to the changed path), verifying prior refunds/reversals, differentiating settled debits from temporary holds, assigning an owner/checkpoint for unresolved cases, and reconciling the full exposed cohort must precede blind refunds or reopening.",
    ],
    defensibleAnswer:
      "Pause the changed path and keep the prior path available. Ask Operations to verify prior remedies before correcting confirmed duplicates under the applicable policy. Explain pending authorizations separately; give unresolved cases an owner and an update checkpoint. Check the rest of the exposed orders and require reconciliation plus monitored recovery before resuming.",
    acceptableAlternatives:
      "Restrict exposure to a verified unaffected cohort only if isolation can be demonstrated. Do not assume such a cohort exists.",
  },
];

export const CASE_BY_ID: Readonly<Record<CaseId, CaseSpec>> = {
  "checkout-mix": CASE_SPECS[0],
  "payment-retry": CASE_SPECS[1],
  "duplicate-charge": CASE_SPECS[2],
};

export function getCaseSpec(caseId: string): CaseSpec | undefined {
  return (CASE_BY_ID as Partial<Record<string, CaseSpec>>)[caseId];
}

export function resolveChallengeId(
  spec: CaseSpec,
  stanceId: string,
  revealsBeforeInitial: readonly { id: string; phase: RevealPhase }[]
): string | undefined {
  const stance = spec.stances.find((candidate) => candidate.id === stanceId);
  if (!stance) return undefined;

  if (stance.whenAllFactsRevealed) {
    const initialRevealIds = new Set(
      revealsBeforeInitial
        .filter((entry) => entry.phase === "investigate")
        .map((entry) => entry.id)
    );
    const hasAllRequired = stance.whenAllFactsRevealed.factIds.every((id) =>
      initialRevealIds.has(id)
    );
    if (hasAllRequired) {
      return stance.whenAllFactsRevealed.challengeId;
    }
  }

  return stance.defaultChallengeId;
}

export function projectCandidateCaseView(
  spec: CaseSpec,
  run?: CaseRun
): CandidateCaseView {
  const revealById = new Map((run?.reveals ?? []).map((entry) => [entry.id, entry]));

  const factButtons = spec.facts.map((fact) => {
    const reveal = revealById.get(fact.id);
    if (!reveal) {
      return {
        id: fact.id,
        question: fact.question,
        revealed: false,
      };
    }

    return {
      id: fact.id,
      question: fact.question,
      revealed: true,
      phase: reveal.phase,
      response: fact.response,
    };
  });

  const stage = run?.stage ?? "investigate";
  const revealedHint =
    run?.hintAt !== undefined ? { phase: run.hintAt, text: spec.hint } : undefined;
  const challengeText =
    stage !== "investigate" && run?.challengeId
      ? spec.challenges[run.challengeId]
      : undefined;
  const transferQuestion =
    stage === "transfer" || stage === "review" ? spec.transferQuestion : undefined;

  const review =
    stage === "review"
      ? {
          rubric: spec.rubric,
          unsupportedLeap: spec.unsupportedLeap,
          reasoningSteps: spec.reasoningSteps,
          defensibleAnswer: spec.defensibleAnswer,
          acceptableAlternatives: spec.acceptableAlternatives,
          transferAnchor: spec.transferAnchor,
          unusedFacts: spec.facts.filter((fact) => !revealById.has(fact.id)),
        }
      : undefined;

  return {
    id: spec.id,
    version: spec.version,
    title: spec.title,
    difficulty: spec.difficulty,
    skill: spec.skill,
    stage,
    promptParagraphs: spec.promptParagraphs,
    startingTable: spec.startingTable,
    tableNote: spec.tableNote,
    taskHeading: spec.taskHeading,
    taskQuestions: spec.taskQuestions,
    factButtons,
    revealedHint,
    stances: spec.stances.map(({ id, label }) => ({ id, label })),
    challengeText,
    transferQuestion,
    review,
  };
}

export function validateCaseCatalog(specs: readonly CaseSpec[] = CASE_SPECS): string[] {
  const errors: string[] = [];
  const seenCaseIds = new Set<string>();

  for (const spec of specs) {
    if (seenCaseIds.has(spec.id)) {
      errors.push(`Duplicate case id: ${spec.id}`);
    }
    seenCaseIds.add(spec.id);

    const factIds = new Set<string>();
    for (const fact of spec.facts) {
      if (factIds.has(fact.id)) {
        errors.push(`${spec.id} has duplicate fact id: ${fact.id}`);
      }
      factIds.add(fact.id);
    }

    const stanceIds = new Set<string>();
    for (const stance of spec.stances) {
      if (stanceIds.has(stance.id)) {
        errors.push(`${spec.id} has duplicate stance id: ${stance.id}`);
      }
      stanceIds.add(stance.id);
      if (!spec.challenges[stance.defaultChallengeId]) {
        errors.push(
          `${spec.id} stance ${stance.id} references missing challenge ${stance.defaultChallengeId}`
        );
      }
      if (stance.whenAllFactsRevealed) {
        if (!spec.challenges[stance.whenAllFactsRevealed.challengeId]) {
          errors.push(
            `${spec.id} conditional challenge missing: ${stance.whenAllFactsRevealed.challengeId}`
          );
        }
        for (const factId of stance.whenAllFactsRevealed.factIds) {
          if (!factIds.has(factId)) {
            errors.push(`${spec.id} conditional fact missing: ${factId}`);
          }
        }
      }
    }
  }

  return errors;
}
