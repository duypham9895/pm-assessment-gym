import {
  deriveAiEvalGateMetrics,
  deriveAiPricingMetrics,
  deriveCheckoutMetrics,
  deriveCommercialMarginMetrics,
  deriveDiscoverySignalMetrics,
  deriveDuplicateChargeMetrics,
  deriveRetryMetrics,
  deriveRoadmapConstraintMetrics,
  deriveStrategyCannibalizationMetrics,
  formatPair,
  formatPercent,
  formatPercentagePoints,
} from "./math.js";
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
const discoveryMetrics = deriveDiscoverySignalMetrics();
const roadmapMetrics = deriveRoadmapConstraintMetrics();
const aiEvalMetrics = deriveAiEvalGateMetrics();
const aiPricingMetrics = deriveAiPricingMetrics();
const strategyMetrics = deriveStrategyCannibalizationMetrics();
const commercialMetrics = deriveCommercialMarginMetrics();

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
  {
    id: "discovery-signal-trap",
    version: 1,
    title: "Should we build Jira sync to fix trial conversion?",
    difficulty: "medium",
    skill: "customer discovery and evidence framing",
    briefSummary:
      "Trial-to-paid conversion fell from 24% to 18%. An exit survey shows 55% citing missing integrations, and Sales logged six enterprise Jira requests. Interrogate the funnel and survey bias before committing engineering quarters.",
    promptParagraphs: [
      "You own growth and onboarding for a B2B workflow tool. Over one quarter, overall trial-to-paid conversion dropped from 24% to 18%. A churned-trial exit survey shows 55% of respondents selecting 'Missing integrations', and Sales forwarded six enterprise prospect notes requesting two-way Jira sync. Engineering asks whether to dedicate Q1 to building Jira sync.",
    ],
    startingTable: {
      headers: [
        "Metric",
        "Prior quarter",
        "Current quarter",
      ],
      rows: [
        [
          "Trial-to-paid conversion",
          `${formatPair([discoveryMetrics.priorQuarter.paid, discoveryMetrics.priorQuarter.trials])} (${formatPercent(discoveryMetrics.priorOverallPaidRate)})`,
          `${formatPair([discoveryMetrics.currentQuarter.paid, discoveryMetrics.currentQuarter.trials])} (${formatPercent(discoveryMetrics.currentOverallPaidRate)})`,
        ],
        [
          "Exit survey: missing integrations",
          "Not collected",
          `${formatPair([discoveryMetrics.exitSurvey.missingIntegrationsCount, discoveryMetrics.exitSurvey.respondents])} (${formatPercent(discoveryMetrics.surveyMissingIntegrationsShare)})`,
        ],
        [
          "Enterprise sales requests logged",
          "2 requests",
          "6 requests (Jira sync)",
        ],
      ],
    },
    tableNote:
      "These are fictional product figures. Only the summary table is visible until you request deeper evidence from Analytics, Support, or Sales.",
    taskHeading: "Your turn · 5-minute guide",
    taskQuestions: [
      "Which evidence gaps could make the 55% exit-survey signal misleading?",
      "What would you ask Analytics and Support to inspect before scoping a multi-month integration?",
      "State your recommendation to Engineering and Sales, including the discovery check that would overturn it.",
    ],
    facts: [
      {
        id: "funnel",
        question: "Where inside the trial funnel did conversion drop?",
        response: `Day-1 workspace setup completion fell from ${discoveryMetrics.priorQuarter.activated} / ${discoveryMetrics.priorQuarter.trials} (${formatPercent(discoveryMetrics.priorActivationRate)}) to ${discoveryMetrics.currentQuarter.activated} / ${discoveryMetrics.currentQuarter.trials} (${formatPercent(discoveryMetrics.currentActivationRate)}). Among trials that completed setup, paid conversion actually edged up from ${formatPercent(discoveryMetrics.priorPaidGivenActivatedRate, 1)} to ${formatPercent(discoveryMetrics.currentPaidGivenActivatedRate, 1)}.`,
      },
      {
        id: "survey_bias",
        question: "Who received the exit survey and what options existed?",
        response: `The survey went only to ${discoveryMetrics.exitSurvey.invitedUpmarket} upmarket trial admins who had already connected SSO. Only ${discoveryMetrics.exitSurvey.respondents} of ${discoveryMetrics.exitSurvey.churnedTrials} total churned trials (${formatPercent(discoveryMetrics.surveyResponseCoverageOfChurn, 1)}) responded, and 'Blocked during initial CSV or permission setup' was not an option.`,
      },
      {
        id: "segment_mix",
        question: "Did trial acquisition mix or onboarding steps change?",
        response:
          "Self-serve SMB trials rose after a new campaign, and two weeks into the quarter Engineering shipped a stricter workspace CSV-and-SSO permission gate at step 2 of setup without per-step drop-off alerts.",
      },
      {
        id: "enterprise_deals",
        question: "Did those six enterprise deals stall only on Jira sync?",
        response:
          "Four of the six prospects completed security review only after asking for webhook export; two have not run an active pilot team yet. None tested the new setup gate directly.",
      },
    ],
    hint: "Separate setup activation from post-activation conversion, then check who was excluded from the 40 survey responses.",
    stances: [
      {
        id: "build_jira",
        label: "Commit Q1 to Jira two-way sync",
        defaultChallengeId: "build_jira",
      },
      {
        id: "fix_activation",
        label: "Hold Jira sync and diagnose the setup drop first",
        defaultChallengeId: "fix_activation",
        whenAllFactsRevealed: {
          factIds: ["funnel", "survey_bias", "enterprise_deals"],
          challengeId: "fix_activation_verified",
        },
      },
      {
        id: "run_discovery",
        label: "Run unbiased churn discovery before locking roadmap",
        defaultChallengeId: "run_discovery",
      },
    ],
    challenges: {
      build_jira:
        "Even if Jira sync ships on schedule, what happens to the 300 trials failing day-1 setup who never reach integration settings?",
      fix_activation:
        "Sales insists Jira sync costs us six enterprise deals if we wait. How do you test enterprise willingness-to-buy without starving the onboarding fix?",
      fix_activation_verified:
        "You separated setup failure from survey bias. How do you unblock onboarding quickly while validating whether enterprise buyers actually pay for Jira sync?",
      run_discovery:
        "Engineering already has three days idle before sprint planning. What exact behavioral cut and 5-customer interview protocol would you finish before sprint lock?",
    },
    transferQuestion:
      "A B2B payments team sees NPS survey responses overwhelmingly ask for dark mode while support tickets pile up on reconciliation export timeouts. How do you prevent survey bias from hijacking the roadmap?",
    transferAnchor:
      "Check response coverage and sampling frame first, pair behavioral failure rates against non-respondent behavior, and test willingness-to-pay or workflow blockers before building requested polish.",
    rubric: {
      measurement:
        "Activated-to-paid stability (34.3% -> 36%), setup drop (70% -> 50%), and 40/492 survey denominator",
      inference:
        "Sampling frame bias + feature requests != pain mechanism",
      decision:
        "Pause Jira commitment, fix/instrument setup gate, and run lightweight deal/webhook validation",
    },
    unsupportedLeap:
      "Treating 22 responses from a biased 40-person upmarket survey (4.5% of all 492 churned trials) or 6 unvalidated sales notes as proof that Jira sync caused the 6-point conversion drop.",
    reasoningSteps: [
      `Overall trial-to-paid conversion dropped from ${formatPercent(discoveryMetrics.priorOverallPaidRate)} to ${formatPercent(discoveryMetrics.currentOverallPaidRate)} (${formatPercentagePoints(discoveryMetrics.overallPaidDeltaPp)}).`,
      `Splitting the funnel shows setup activation fell from ${formatPercent(discoveryMetrics.priorActivationRate)} to ${formatPercent(discoveryMetrics.currentActivationRate)} (${formatPercentagePoints(discoveryMetrics.activationDeltaPp)}), whereas paid conversion among activated trials stayed healthy at ${formatPercent(discoveryMetrics.currentPaidGivenActivatedRate, 1)} vs ${formatPercent(discoveryMetrics.priorPaidGivenActivatedRate, 1)}.`,
      `The 55% 'Missing integrations' figure covers only ${discoveryMetrics.exitSurvey.missingIntegrationsCount} of ${discoveryMetrics.exitSurvey.churnedTrials} total churned trials (${formatPercent(discoveryMetrics.missingIntegrationsShareOfAllChurn, 1)}) because the survey sampled upmarket SSO users and omitted setup friction options.`,
      "Fixing the day-2 setup permission gate addresses the true causal bottleneck; enterprise Jira sync needs targeted deal validation (such as webhook export or a signed pilot commitment) before taking full quarterly capacity.",
    ],
    defensibleAnswer:
      "Do not commit Q1 to two-way Jira sync yet. Funnel data shows activated accounts still convert at 36%, while day-1 setup fell 20 percentage points from 70% to 50%. The 55% exit-survey claim reflects only 22 upmarket respondents out of 492 churned trials and excluded setup failures. I would diagnose and fix the step-2 permission gate first, instrument per-step setup drop-off, interview unactivated churned trials, and test the six enterprise prospects with lightweight webhook export plus clear pilot criteria before scoping Jira sync.",
    acceptableAlternatives:
      "Running a 48-hour diagnostic and 8 non-respondent interviews before locking sprint scope is also defensible if Engineering pairs onboarding instrumentation immediately.",
  },
  {
    id: "roadmap-binding-constraint",
    version: 1,
    title: "Which Q1 roadmap bets survive an 8-week ceiling?",
    difficulty: "hard",
    skill: "roadmap prioritization under constraints",
    briefSummary:
      "Your squad has 8 engineer-weeks in Q1 against 14 weeks of urgent demands: a card-network mandate carrying $45k/month penalties, a $120k ARR enterprise ERP renewal demand, and mid-market invoice churn. Slice scope and sequence under hard capacity.",
    promptParagraphs: [
      "You lead Product for a B2B billing platform entering Q1 with 8 total engineer-weeks of squad capacity. Three urgent requests total 14 engineer-weeks: (1) a card-network cryptogram mandate taking effect Week 6 with $45,000/month non-compliance fines, (2) a 6-week full ERP bi-directional sync requested for a $120,000 ARR enterprise renewal closing Week 8, and (3) a 4-week invoice reconciliation parser fix across 400 mid-market accounts.",
    ],
    startingTable: {
      headers: [
        "Candidate bet",
        "Requested effort",
        "Stated stake & deadline",
      ],
      rows: [
        [
          "1. Card-network cryptogram mandate",
          `${roadmapMetrics.complianceFullWeeks} eng-weeks`,
          "$45,000/mo penalty starting Week 6",
        ],
        [
          "2. Enterprise ERP two-way sync",
          `${roadmapMetrics.erpFullWeeks} eng-weeks`,
          "$120,000 ARR renewal closing Week 8",
        ],
        [
          "3. Mid-market invoice reconciliation fix",
          `${roadmapMetrics.retentionFixWeeks} eng-weeks`,
          "Affects 400 accounts; no single deadline",
        ],
        [
          "Available Q1 capacity",
          `${roadmapMetrics.availableWeeks} eng-weeks`,
          `${roadmapMetrics.capacityDeficitWeeks} eng-week deficit`,
        ],
      ],
    },
    tableNote:
      "All numbers are fictional Q1 planning figures. Ask for scope decomposition, workaround feasibility, churn attribution, and delivery risk before locking the commitment.",
    taskHeading: "Your turn · 5-minute guide",
    taskQuestions: [
      "How do you resolve the 6-week capacity deficit without missing hard legal or renewal gates?",
      "Which cost-of-delay and compounding revenue facts change the ranking between ERP sync and reconciliation?",
      "Deliver your Now / Next / Not-Now Q1 plan, naming what you descope and what trigger would reopen it.",
    ],
    facts: [
      {
        id: "compliance_scope",
        question: "Must all 4 weeks of the card-network mandate ship before Week 6?",
        response: `Only the ${roadmapMetrics.complianceMandateSliceWeeks}-week gateway cryptogram field slice is legally mandatory by Week 6 to avoid the $45,000/month fine; the remaining 2 weeks are internal admin reporting polish.`,
      },
      {
        id: "erp_workaround",
        question: "What does the $120k enterprise renewal actually need at Week 8?",
        response: `Procurement requires automated weekly general-ledger reconciliation exports by Week 8 to sign. Engineering confirms a scheduled GL CSV export plus webhook takes ${roadmapMetrics.erpWorkaroundWeeks} engineer-week and satisfies the contract checklist; full two-way ERP sync is a Q2 nice-to-have.`,
      },
      {
        id: "churn_attribution",
        question: "How much mid-market churn ties directly to invoice reconciliation?",
        response: `Last quarter, ${roadmapMetrics.reconciliationChurnedAccounts} of ${roadmapMetrics.churnedMidMarketAccounts} churned mid-market accounts (${formatPercent(roadmapMetrics.reconciliationChurnShare, 1)}) cited recurring reconciliation mismatches at $500 MRR each ($7,500/month lost MRR, or $90,000 annualized recurring bleed compounding every month unfixed).`,
      },
      {
        id: "buffer_risk",
        question: "How reliable are effort estimates without an incident buffer?",
        response: `Over the past four quarters, unplanned production incidents consumed an average of ${roadmapMetrics.incidentBufferWeeks} engineer-week per quarter across this squad.`,
      },
    ],
    hint: "Decompose fixed-scope requests into mandatory compliance/contract slices versus polish, then compare compounding MRR bleed against one-time workarounds.",
    stances: [
      {
        id: "compliance_plus_sales",
        label: "Ship full mandate (4w) + start full ERP sync (4w partial)",
        defaultChallengeId: "compliance_plus_sales",
      },
      {
        id: "compliance_plus_retention",
        label: "Ship full mandate (4w) + full reconciliation fix (4w)",
        defaultChallengeId: "compliance_plus_retention",
      },
      {
        id: "descope_and_sequence",
        label: "Slice mandate (2w) + ERP export (1w) + reconciliation (4w) + 1w buffer",
        defaultChallengeId: "descope_and_sequence",
        whenAllFactsRevealed: {
          factIds: ["compliance_scope", "erp_workaround", "churn_attribution"],
          challengeId: "descope_verified",
        },
      },
    ],
    challenges: {
      compliance_plus_sales:
        "Shipping half of a 6-week ERP sync leaves the enterprise buyer with nothing usable at Week 8 while mid-market churn continues bleeding $7,500 MRR/month. How do you avoid failing both?",
      compliance_plus_retention:
        "If you ignore the Week-8 enterprise renewal completely and keep zero buffer for incidents, what happens if one production bug pushes the reconciliation fix past Q1?",
      descope_and_sequence:
        "The Enterprise AE still pushes for full two-way ERP sync in Q1. What commercial boundary and explicit trigger do you set so scope does not creep back above 8 weeks?",
      descope_verified:
        "Your scoped plan fills all 8 weeks cleanly (2 + 1 + 4 + 1 = 8w). If the 2-week cryptogram slice slips by 5 days in Week 4, which bet yields first and why?",
    },
    transferQuestion:
      "Mid-quarter, a flagship prospect asks for custom SAML role mapping (5 weeks) to close a $90k deal while activation dropped 15 points after a recent billing change. What framework prevents reactive roadmap thrashing?",
    transferAnchor:
      "Name the single binding constraint, test whether a minimal workaround satisfies the contract gate, and sequence against compounding revenue/activation loss with an explicit Not-Now list and reopen trigger.",
    rubric: {
      measurement:
        "8w capacity vs 14w asks, 2w mandatory slice vs 4w, 1w export vs 6w sync, and 62.5% ($7,500/mo MRR) churn cost",
      inference:
        "Fixed-scope compliance/sales asks can be decomposed; compounding MRR churn != static one-off effort",
      decision:
        "Sequence Week-6 cryptogram (2w) + Week-8 CSV export (1w) + reconciliation fix (4w) + 1w buffer, explicitly cutting admin polish and full ERP sync to Q2",
    },
    unsupportedLeap:
      "Accepting raw 4w/6w effort estimates as indivisible commitments or ranking the $120k ARR renewal above the compounding $90k+/year mid-market churn bleed without checking a 1-week workaround.",
    reasoningSteps: [
      `Requested bets sum to ${roadmapMetrics.requestedTotalWeeks} engineer-weeks against ${roadmapMetrics.availableWeeks} available (${roadmapMetrics.capacityDeficitWeeks}-week deficit), making all-three full delivery impossible.`,
      `Decomposing constraints unlocks exact sequencing: mandatory cryptogram compliance requires ${roadmapMetrics.complianceMandateSliceWeeks}w before Week 6 (deferring 2w admin polish), while a scheduled GL CSV/webhook (${roadmapMetrics.erpWorkaroundWeeks}w) secures the Week-8 $120,000 ARR renewal.`,
      `Reconciliation mismatches drove ${roadmapMetrics.reconciliationChurnedAccounts}/${roadmapMetrics.churnedMidMarketAccounts} mid-market churns (${formatPercent(roadmapMetrics.reconciliationChurnShare, 1)}), costing $7,500/month ($90,000/year) in compounding MRR bleed.`,
      `Sequencing 2w cryptogram + 1w GL export + 4w reconciliation fix + 1w incident buffer hits exactly ${roadmapMetrics.scopedPlanTotalWeeks}w while hitting every external deadline and stopping the compounding retention leak.`,
    ],
    defensibleAnswer:
      "Do not take the raw 4w/6w scopes as fixed. Commit Q1 to four scoped pieces totaling 8 engineer-weeks: (1) 2-week mandatory cryptogram field slice first to clear the Week-6 $45k/mo penalty gate (cut 2w admin polish to Not-Now); (2) 1-week scheduled GL CSV + webhook export to satisfy the Week-8 $120k enterprise renewal; (3) 4-week invoice reconciliation fix to stop the $7,500/mo compounding mid-market churn (62.5% of recent churns); and (4) 1-week incident buffer. Defer full two-way ERP sync to Q2 unless two additional $100k+ enterprise deals sign conditional commitments.",
    acceptableAlternatives:
      "Shipping the 2w compliance slice and 4w reconciliation fix first while validating the 1w CSV export sign-off with the enterprise buyer in Week 1 is also defensible if capacity risk runs high.",
  },
  {
    id: "ai-eval-launch-gate",
    version: 1,
    title: "Should we ship the +9pt higher-accuracy AI support model?",
    difficulty: "hard",
    skill: "AI evals, guardrails, and inference COGS",
    briefSummary:
      "Offline evals show the new reasoning model improves answer accuracy from 72% to 81%, but p95 latency jumps to 4,600ms and cost per ticket triples+ to $0.065. Interrogate segment hallucination rates, seat margin, and routing options before launch.",
    promptParagraphs: [
      "You are the AI PM for a B2B customer-support copilot priced at $29/seat/month (averaging 400 resolved drafts per seat monthly). Engineering benchmarked a larger reasoning model: offline quality rose from 72% to 81% across 500 historical tickets, but p95 response latency rose from 1,900ms to 4,600ms and cost per ticket increased from $0.015 to $0.065. Leadership asks if we can ship 100% traffic to the new model Monday.",
    ],
    startingTable: {
      headers: [
        "Metric",
        "Current Flash model",
        "Candidate Reasoning model",
      ],
      rows: [
        [
          "Offline eval accuracy",
          `${aiEvalMetrics.baseline.qualityScorePct}%`,
          `${aiEvalMetrics.candidate.qualityScorePct}%`,
        ],
        [
          "p95 response latency",
          `${aiEvalMetrics.baseline.p95LatencyMs.toLocaleString("en-US")} ms`,
          `${aiEvalMetrics.candidate.p95LatencyMs.toLocaleString("en-US")} ms`,
        ],
        [
          "Cost per ticket draft",
          `$${aiEvalMetrics.baseline.costPerTicketUsd.toFixed(3)}`,
          `$${aiEvalMetrics.candidate.costPerTicketUsd.toFixed(3)}`,
        ],
      ],
    },
    tableNote:
      "Fictional eval benchmark numbers. Request segment hallucination slices, seat unit economics, latency impact, and routing fallback options before locking launch.",
    taskHeading: "Your turn · 5-minute guide",
    taskQuestions: [
      "How does the aggregate +9 percentage-point gain hide commercial and safety failure modes?",
      "What segment-level eval and fallback guardrails must exist before any production traffic hits the new model?",
      "Give a concrete launch decision with routing rules and explicit rollback thresholds.",
    ],
    facts: [
      {
        id: "hallucination_slice",
        question: "What did hallucination evals show by customer vertical?",
        response: `Overall unsupported-claim hallucination rose from ${aiEvalMetrics.baseline.hallucinationRatePct}% to ${aiEvalMetrics.candidate.hallucinationRatePct}%, driven by regulated fintech/healthcare accounts hitting ${aiEvalMetrics.candidate.regulatedHallucinationRatePct}% fabricated policy citations when prompts lacked tool grounding.`,
      },
      {
        id: "unit_economics",
        question: "What happens to $29 seat gross margin at 100% rollout?",
        response: `At ${aiEvalMetrics.candidate.monthlyTicketsPerSeat} tickets/seat/month, inference COGS jumps from $${aiEvalMetrics.baselineCogsPerSeatUsd.toFixed(2)}/seat (${formatPercent(aiEvalMetrics.baselineGrossMarginRate, 1)} gross margin) to $${aiEvalMetrics.candidateCogsPerSeatUsd.toFixed(2)}/seat (${formatPercent(aiEvalMetrics.candidateGrossMarginRate, 1)} gross margin) on a $29 seat before hosting or support costs.`,
      },
      {
        id: "latency_drop",
        question: "How do agents behave above 3,000ms latency?",
        response:
          "In a small dogfood trace, agents abandoned or manually overrode 28% of drafts whenever generation exceeded 3,200ms.",
      },
      {
        id: "routing_split",
        question: "Do all tickets actually need the heavier reasoning model?",
        response:
          "Classifier logs show 70% of incoming tickets are routine FAQ/status replies where the Flash model already scores 84% accuracy; only 30% are multi-step troubleshooting tickets where the reasoning model delivers the real lift.",
      },
    ],
    hint: "Compute seat-level COGS at 400 tickets and separate routine 70% traffic from regulated high-stakes slices.",
    stances: [
      {
        id: "ship_all",
        label: "Ship 100% traffic Monday on +9pt accuracy lift",
        defaultChallengeId: "ship_all",
      },
      {
        id: "reject_all",
        label: "Reject the new model and stay 100% on Flash",
        defaultChallengeId: "reject_all",
      },
      {
        id: "gated_hybrid",
        label: "Route only 30% complex non-regulated tickets with grounded RAG + fallback",
        defaultChallengeId: "gated_hybrid",
        whenAllFactsRevealed: {
          factIds: ["hallucination_slice", "unit_economics", "routing_split"],
          challengeId: "gated_hybrid_verified",
        },
      },
    ],
    challenges: {
      ship_all:
        "Gross margin collapses from 79.3% to 10.3% while regulated accounts face a 9.2% fabricated-citation rate. What single number justifies risking legal exposure and negative net margin?",
      reject_all:
        "Enterprise buyers are churning over complex multi-step troubleshooting quality, which improved sharply on the 30% hard slice. How do you capture that retention win without paying 4x COGS everywhere?",
      gated_hybrid:
        "Even with a 70/30 confidence router, what keeps a router bug or latency spike above 3,200ms from breaking agent workflow or bleeding COGS?",
      gated_hybrid_verified:
        "At 70% Flash / 30% Reasoning, blended COGS drops to $12/seat (58.6% margin) while excluding regulated verticals pending retrieval grounding. What automated online eval gate must hold during a 10% canary?",
    },
    transferQuestion:
      "Your AI code-review assistant cuts false positives by 12% using a reasoning model that costs 5x per PR and adds 8s latency. What evaluation and routing architecture protects both developer adoption and unit economics?",
    transferAnchor:
      "Keep fast/cheap models for low-risk lints, gate heavy reasoning behind confidence/diff-complexity thresholds with strict timeout fallback, and track cost per accepted comment alongside precision/hallucination guardrails.",
    rubric: {
      measurement:
        "Seat COGS ($6 -> $26 on $29 seat), 79.3% -> 10.3% gross margin, 9.2% regulated hallucination, and 70/30 ticket mix",
      inference:
        "Aggregate offline accuracy (+9pt) masks vertical safety risk, latency cliff (>3.2s), and gross-margin collapse",
      decision:
        "Block 100% launch; ship grounded 70/30 complex-ticket routing (excluding regulated accounts until citation evals pass) with Flash fallback and canary COGS/latency triggers",
    },
    unsupportedLeap:
      "Shipping 100% production traffic solely on an aggregate +9 percentage-point offline accuracy average without segment hallucination guardrails or seat-level COGS math.",
    reasoningSteps: [
      `At 400 tickets/seat/month, 100% rollout raises inference COGS from $${aiEvalMetrics.baselineCogsPerSeatUsd.toFixed(2)} to $${aiEvalMetrics.candidateCogsPerSeatUsd.toFixed(2)} per $29 seat, compressing gross margin from ${formatPercent(aiEvalMetrics.baselineGrossMarginRate, 1)} to ${formatPercent(aiEvalMetrics.candidateGrossMarginRate, 1)}.`,
      `Regulated vertical accuracy fails safety thresholds at ${aiEvalMetrics.candidate.regulatedHallucinationRatePct}% hallucinated policy citations, while p95 latency (${aiEvalMetrics.candidate.p95LatencyMs}ms) exceeds the 3,200ms abandonment cliff.`,
      `Because ${Math.round(aiEvalMetrics.hybridSimpleShare * 100)}% of tickets are routine FAQ queries already handled cleanly by Flash, conditional routing drops blended cost to $${aiEvalMetrics.hybridCostPerTicketUsd.toFixed(3)}/ticket ($${aiEvalMetrics.hybridCogsPerSeatUsd.toFixed(2)}/seat, ${formatPercent(aiEvalMetrics.hybridGrossMarginRate, 1)} margin).`,
      "Ship behind a strict gate: route only non-regulated complex tickets with retrieval-grounded citation checks, automatic Flash fallback at 2,800ms, and a 10% canary monitoring override rate and per-seat COGS.",
    ],
    defensibleAnswer:
      "Do not ship 100% traffic Monday. A full rollout collapses $29 seat gross margin from 79.3% to 10.3%, triggers 28% agent abandonment above 3,200ms latency, and exposes regulated accounts to 9.2% policy hallucinations. Instead, gate the reasoning model on a 10% canary strictly for non-regulated complex troubleshooting tickets (30% of volume), bringing blended COGS down to $12/seat while keeping Flash for the 70% routine slice. Require retrieval grounding plus a 2,800ms timeout fallback to Flash, and halt expansion if regulated hallucination exceeds 2% or blended seat COGS exceeds $14.",
    acceptableAlternatives:
      "Delaying any external canary until prompt caching and RAG citation verification cut regulated hallucinations below 2% and reduce reasoning cost per ticket is also fully defensible.",
  },
  {
    id: "ai-pricing-packaging",
    version: 1,
    title: "How should we re-price an unlimited $49 AI plan bleeding margin?",
    difficulty: "hard",
    skill: "AI pricing, packaging, and gross margin",
    briefSummary:
      "Your 1,000 accounts pay $49/month flat for 'unlimited' AI workflows. While 900 normal teams generate 88.6% margin, 100 power accounts average 2,600 runs at $104 COGS each (-112.2% margin). Redesign packaging without triggering mass churn.",
    promptParagraphs: [
      "You own commercial packaging for an AI document-extraction SaaS with 1,000 active accounts on a single $49/month 'Unlimited' plan ($49,000 MRR). Finance flags that overall AI gross margin fell to 68.5% because a small cohort runs heavy batch automation overnight. You need a Q2 pricing and packaging change that stops negative-margin accounts while preserving growth.",
    ],
    startingTable: {
      headers: [
        "Customer cohort",
        "Accounts",
        "Avg monthly runs",
        "COGS ($0.04/run)",
      ],
      rows: [
        [
          "Standard teams (90%)",
          `${aiPricingMetrics.standardAccounts}`,
          `${aiPricingMetrics.standardAvgRuns}`,
          `$${aiPricingMetrics.standardCogsPerAccountUsd.toFixed(2)}/acct`,
        ],
        [
          "Power batch users (10%)",
          `${aiPricingMetrics.powerAccounts}`,
          `${aiPricingMetrics.powerAvgRuns.toLocaleString("en-US")}`,
          `$${aiPricingMetrics.powerCogsPerAccountUsd.toFixed(2)}/acct`,
        ],
        [
          "Total monthly",
          `${aiPricingMetrics.totalAccounts.toLocaleString("en-US")}`,
          "Weighted mix",
          `$${aiPricingMetrics.flatTotalCogsUsd.toLocaleString("en-US")} COGS vs $${aiPricingMetrics.flatTotalRevenueUsd.toLocaleString("en-US")} MRR`,
        ],
      ],
    },
    tableNote:
      "Fictional SaaS unit economics. Request usage distribution details, caching/cost levers, contractual notice terms, and competitive switching barriers before picking a pricing model.",
    taskHeading: "Your turn · 5-minute guide",
    taskQuestions: [
      "Show the exact per-cohort margin distortion hidden inside the 68.5% aggregate margin.",
      "What technical and packaging changes separate honest growth from abusive margin drain?",
      "Recommend the new tier/hybrid structure, grandfathering window, and churn guardrails.",
    ],
    facts: [
      {
        id: "distribution",
        question: "How concentrated is usage inside the 900 standard accounts?",
        response:
          "95% of standard accounts stay under 420 runs/month; only 18 accounts in the power cohort drive 60% of total API spend via unattended cron scripts.",
      },
      {
        id: "caching_lever",
        question: "Can prompt caching and model routing lower cost per run?",
        response: `Engineering estimates repeated-template caching plus batch-queue routing lowers average COGS from $${aiPricingMetrics.costPerRunUsd.toFixed(3)} to $${aiPricingMetrics.cachedCostPerRunUsd.toFixed(3)}/run within 3 weeks.`,
      },
      {
        id: "wtp_signal",
        question: "What do power users say about value and switching costs?",
        response:
          "In 6 customer calls, power accounts save 25+ analyst hours/month and indicated willingness to pay $120-$180/month for dedicated batch throughput and priority SLA, whereas SMB teams strongly anchor around $49 predictable monthly spend.",
      },
      {
        id: "contract_terms",
        question: "Do annual contracts or self-serve terms constrain immediate changes?",
        response:
          "Self-serve monthly terms allow pricing updates with 30-day notice; 110 accounts are on annual plans renewing across Q2-Q3.",
      },
    ],
    hint: "Pair cost-engineering ($0.04 -> $0.015/run) with a hybrid base tier that leaves 90%+ of standard teams untouched at $49 while charging overages or an Enterprise batch tier above 500 runs.",
    stances: [
      {
        id: "raise_flat",
        label: "Raise the flat plan from $49 to $99 for everyone",
        defaultChallengeId: "raise_flat",
      },
      {
        id: "hard_cap_49",
        label: "Keep $49 flat and hard-block all accounts after 500 runs",
        defaultChallengeId: "hard_cap_49",
      },
      {
        id: "hybrid_and_cache",
        label: "Hybrid $49 (500 runs included) + $0.05/run overage/Pro pack + caching",
        defaultChallengeId: "hybrid_and_cache",
        whenAllFactsRevealed: {
          factIds: ["distribution", "caching_lever", "wtp_signal"],
          challengeId: "hybrid_verified",
        },
      },
    ],
    challenges: {
      raise_flat:
        "Raising prices 2x on the 900 standard accounts averaging $5.60 COGS drives avoidable SMB churn while the 2,600-run power cohort ($104 COGS) STILL loses money at $99. Why punish the profitable 90%?",
      hard_cap_49:
        "Hard-blocking power users mid-workflow turns your highest-value $150+ WTP accounts into immediate churn instead of expansion revenue. Why cap expansion instead of pricing usage?",
      hybrid_and_cache:
        "Users fear surprise bills on usage pricing. How do you design alerts, credit packs, and annual-contract transitions so SMBs feel protected?",
      hybrid_verified:
        "With caching ($0.015/run) + hybrid $49 (500 included) + $0.05/extra run, a 2,600-run account pays $154 against $39 COGS (74.7% margin). How do you verify 30-day transition retention before flipping annual renewals?",
    },
    transferQuestion:
      "You launch an AI meeting assistant priced at $20/seat/month where 8% of users record 60 hours/week of video transcription. How do you design fair-use and hybrid packaging before launching paid ads?",
    transferAnchor:
      "Benchmark p90 normal usage as the included base allowance, enforce soft alerts + prepaid minute/credit packs or a Pro tier above p95, and pair packaging with cheaper transcription routing for low-priority batch jobs.",
    rubric: {
      measurement:
        "Standard cohort ($5.60 COGS, 88.6% margin) vs Power cohort ($104 COGS, -112.2% margin) and hybrid $154 rev / $39 cached COGS",
      inference:
        "68.5% blended margin hides severe cross-subsidy; pure flat increases either churn SMBs or fail to fix heavy-tail unit economics",
      decision:
        "Keep $49 base covering 500 runs (protecting 95%+ of standard users), monetize heavy batch via $0.05/run / $149 Pro pack, deploy caching, and give 30-day soft-alert migration",
    },
    unsupportedLeap:
      "Doubling the flat price for all 1,000 customers or hard-banning top users without pairing usage tiers with caching and willingness-to-pay data.",
    reasoningSteps: [
      `Flat $49 pricing generates $${aiPricingMetrics.flatTotalRevenueUsd.toLocaleString("en-US")} MRR against $${aiPricingMetrics.flatTotalCogsUsd.toLocaleString("en-US")} COGS (${formatPercent(aiPricingMetrics.flatAggregateMarginRate, 1)} blended), masking $${aiPricingMetrics.powerCogsPerAccountUsd.toFixed(2)}/account COGS (${formatPercent(aiPricingMetrics.powerAccountMarginRate, 1)} margin) on the 100 power users.`,
      `Because 95% of standard teams use <= 420 runs/month, setting the $49 base allowance at ${aiPricingMetrics.includedRuns} runs keeps 900+ profitable accounts completely unaffected.`,
      `Combining template caching ($${aiPricingMetrics.costPerRunUsd.toFixed(2)} -> $${aiPricingMetrics.cachedCostPerRunUsd.toFixed(3)}/run) with $0.05/extra run (or a $149/mo Pro Batch tier) turns a ${aiPricingMetrics.powerAvgRuns}-run account from -$55/mo loss into $${aiPricingMetrics.powerHybridRevenuePerAccountUsd.toFixed(0)} revenue vs $${aiPricingMetrics.powerCachedCogsPerAccountUsd.toFixed(0)} COGS (${formatPercent(aiPricingMetrics.powerHybridCachedMarginRate, 1)} margin).`,
      "Roll out with 30-day usage-visibility warnings, opt-in overage caps (no surprise bills), and honored annual terms until renewal.",
    ],
    defensibleAnswer:
      "Replace unlimited flat pricing with a Hybrid Base + Usage model while shipping engineering caching: keep the $49/month Starter tier including 500 runs/month (leaving 95%+ of standard teams unchanged at ~89% margin), introduce a $149/month Batch Pro tier or $25 per 500 extra runs with configurable spend caps so SMBs never get surprise bills, and ship template caching within 3 weeks to cut run COGS from $0.04 to $0.015. Give monthly accounts a 30-day warning banner showing their run history and honor existing annual contracts until renewal.",
    acceptableAlternatives:
      "Launching a $149/mo Dedicated Batch tier alongside a 500-run soft limit + auto-pause toggle (before metered billing goes live) is also a clean phased rollout.",
  },
  {
    id: "strategy-wedge-cannibalization",
    version: 1,
    title: "Should we scale our $49 Lite tier after 60 rapid signups?",
    difficulty: "hard",
    skill: "product strategy and cannibalization analysis",
    briefSummary:
      "Your 6-week self-serve $49/month Lite pilot won 60 new logos quickly alongside a $400/month Core B2B product. Dig into pipeline attribution, downgrade requests, and 90-day retention before expanding marketing spend.",
    promptParagraphs: [
      "You lead Product Strategy for a B2B compliance-automation platform with 120 Core mid-market customers paying $400/month ($48,000 MRR). Six weeks ago, you launched a $49/month self-serve 'Lite' tier aimed at 5-person startups. Signups jumped to 60 accounts ($2,940 MRR). Growth asks to 5x ad spend on the $49 wedge next month.",
    ],
    startingTable: {
      headers: [
        "Product tier",
        "Active accounts",
        "Price / mo",
        "MRR",
      ],
      rows: [
        [
          "Core Mid-Market",
          `${strategyMetrics.coreAccounts}`,
          `$${strategyMetrics.corePriceUsd}`,
          `$${strategyMetrics.coreMrrUsd.toLocaleString("en-US")}`,
        ],
        [
          "Lite Pilot (6 weeks)",
          `${strategyMetrics.liteSignups}`,
          `$${strategyMetrics.litePriceUsd}`,
          `$${strategyMetrics.liteMrrUsd.toLocaleString("en-US")}`,
        ],
      ],
    },
    tableNote:
      "Fictional strategy numbers. Request pipeline overlap, downgrade tickets, retention cohorts, and feature-fencing details before scaling spend.",
    taskHeading: "Your turn · 5-minute guide",
    taskQuestions: [
      "What evidence proves whether Lite is expanding the market or cannibalizing Core?",
      "Which product boundary separates a healthy PLG wedge from self-inflicted ARPU erosion?",
      "State your Where-to-Play / How-to-Win call and concrete gates to scale or kill Lite.",
    ],
    facts: [
      {
        id: "pipeline_overlap",
        question: "Who actually signed up for the 60 Lite accounts?",
        response: `CRM domain matching shows ${strategyMetrics.liteCannibalizedMidMarket} of the ${strategyMetrics.liteSignups} Lite buyers (${formatPercent(strategyMetrics.cannibalizedShareOfLite)}) are 50-200 seat mid-market companies already in active $400/month sales evaluations.`,
      },
      {
        id: "downgrade_pressure",
        question: "Have Core customers reacted to the public $49 pricing page?",
        response: `Account managers logged ${strategyMetrics.coreDowngradeRequests} Core renewal requests asking to downgrade from $${strategyMetrics.corePriceUsd} to $${strategyMetrics.litePriceUsd} (-$${strategyMetrics.perDowngradeMonthlyLossUsd}/account/month, putting $${strategyMetrics.downgradeRevenueAtRiskUsd.toLocaleString("en-US")}/month MRR at risk).`,
      },
      {
        id: "feature_fencing",
        question: "Why can mid-market buyers use Lite instead of Core?",
        response:
          "Lite mistakenly shipped with unlimited workspace viewers, audit-log PDF export, and SAML/role audit bundles — the exact compliance artifacts mid-market teams previously bought Core for.",
      },
      {
        id: "cohort_retention",
        question: "How do 90-day retention and expansion compare?",
        response: `Early cohorts and pre-pilot startup tests show ${strategyMetrics.lite90DayRetentionPct}% 90-day retention for solo startups (high churn after one-off audits) vs ${strategyMetrics.core90DayRetentionPct}% for Core mid-market teams, with only 1 Lite-to-Core upgrade so far.`,
      },
    ],
    hint: "Compare $2,940 Lite MRR gained against $6,318 Core MRR at downgrade risk plus high startup churn.",
    stances: [
      {
        id: "scale_lite",
        label: "5x Lite ad spend immediately on top-of-funnel volume",
        defaultChallengeId: "scale_lite",
      },
      {
        id: "kill_lite",
        label: "Sunset Lite immediately and go 100% enterprise sales",
        defaultChallengeId: "kill_lite",
      },
      {
        id: "refence_wedge",
        label: "Freeze ad spend, re-fence Core compliance value, and test upgrade velocity",
        defaultChallengeId: "refence_wedge",
        whenAllFactsRevealed: {
          factIds: ["pipeline_overlap", "downgrade_pressure", "feature_fencing"],
          challengeId: "refence_verified",
        },
      },
    ],
    challenges: {
      scale_lite:
        "You gain $2,940 MRR at 42% 90-day retention while putting $6,318/month of existing Core renewals and 15 active sales deals at risk. How does scaling ads do anything other than accelerate ARPU collapse?",
      kill_lite:
        "Inbound teams still want a low-friction trial wedge before committing $400/month. Can a time-boxed interactive sandbox or strictly single-seat Lite wedge capture inbound without exposing Core audit exports?",
      refence_wedge:
        "Once you remove audit exports and multi-seat viewers from Lite, signups may drop by half. What metric tells you whether the remaining PLG wedge actually drives net-new Core pipeline?",
      refence_verified:
        "Net MRR impact today is -$3,378/month if the 18 downgrade requests go through unfenced. What two hard fences and 60-day graduation criteria decide whether Lite survives?",
    },
    transferQuestion:
      "A productivity app with a $30/seat Team tier launches a $6 Solo Pro tier that includes shared folders and guest commenting. Signups surge, yet Team expansion stalls. How do you diagnose and fix the wedge boundary?",
    transferAnchor:
      "Check Team-to-Solo domain overlap and downgrade requests, fence multiplayer/admin governance strictly inside the Team tier, and judge the Solo wedge on net-dollar retention and Team upgrade conversion rather than raw signup counts.",
    rubric: {
      measurement:
        "25% Core pipeline overlap (15/60), 18 downgrades ($6,318/mo MRR at risk vs $2,940 gained = -$3,378/mo net), and 42% vs 91% retention",
      inference:
        "Raw Lite signup count is a vanity metric hiding negative net MRR from unfenced enterprise value and weak one-off startup retention",
      decision:
        "Pause ad scale, gate multi-seat/audit exports/SAML strictly behind Core, convert Lite into a bounded single-seat/14-day wedge, and require >= 10% 60-day Core conversion to keep it",
    },
    unsupportedLeap:
      "Scaling paid acquisition based on 60 top-of-funnel signups when 25% came from Core sales pipeline, Core renewals face $6,318/mo downgrade pressure, and solo startups retain at only 42%.",
    reasoningSteps: [
      `Lite brought $${strategyMetrics.liteMrrUsd.toLocaleString("en-US")}/month across ${strategyMetrics.liteSignups} signups, but ${strategyMetrics.liteCannibalizedMidMarket} (${formatPercent(strategyMetrics.cannibalizedShareOfLite)}) were already active Core mid-market prospects.`,
      `Eighteen Core customers requesting downgrades from $${strategyMetrics.corePriceUsd} to $${strategyMetrics.litePriceUsd} threaten $${strategyMetrics.downgradeRevenueAtRiskUsd.toLocaleString("en-US")}/month in MRR — yielding a net -$${Math.abs(strategyMetrics.netMrrImpactIfUnfencedUsd).toLocaleString("en-US")}/month impact even before counting 15 hijacked pipeline deals.`,
      `Unfenced audit-log exports and unlimited viewers gave away Core's mid-market willingness-to-pay trigger while solo startups retained at only ${strategyMetrics.lite90DayRetentionPct}% vs ${strategyMetrics.core90DayRetentionPct}% for Core.`,
      "Freeze Lite ad spend, lock audit exports/multi-seat governance exclusively to Core, reposition Lite as a single-user diagnostic/14-day trial wedge, and set a 60-day kill threshold on net-new Core conversion.",
    ],
    defensibleAnswer:
      "Do not scale Lite ad spend. Currently Lite adds $2,940 MRR while cannibalizing 25% of signups from Core's sales pipeline and risking $6,318/month in Core downgrades (-$3,378/month net MRR), with poor 42% 90-day startup retention. Freeze marketing spend immediately, move audit-log PDF exports, unlimited viewers, and role governance exclusively back to the $400 Core tier, and re-scope Lite to a 1-seat / 14-day diagnostic entry point (or convert it into a reverse trial). Track 60-day Core upgrade rate and net-new MRR; sunset Lite entirely if Core conversion stays below 10%.",
    acceptableAlternatives:
      "Retiring the permanent $49 Lite tier outright in favor of a 14-day reverse trial into Core is equally sound if mid-market outbound/inbound sales capacity is healthy.",
  },
  {
    id: "commercial-margin-recovery",
    version: 1,
    title: "MRR grew +$30k while gross margin fell 28pts — what do you cut?",
    difficulty: "hard",
    skill: "commercial ownership and P&L recovery",
    briefSummary:
      "Q2 MRR grew from $80k to $110k, yet gross margin plunged from 82% to 54% (+$36.2k COGS on +$30k MRR). Audit free-tier inference burn, frontier-model over-routing, and loss-making partner contracts to restore 80%+ margin.",
    promptParagraphs: [
      "You have P&L ownership for an AI invoice-processing product. Between Q1 and Q2, MRR grew 37.5% from $80,000 to $110,000, yet Finance warns gross margin fell from 82.0% to 54.0% — meaning +$30,000 in new MRR added +$36,200 in monthly COGS ($14,400 -> $50,600). The board asks for a 30-day commercial recovery plan restoring gross margin above 80% without halting paid growth.",
    ],
    startingTable: {
      headers: [
        "Financial line",
        "Q1 baseline",
        "Q2 actual",
      ],
      rows: [
        [
          "Monthly Recurring Revenue (MRR)",
          `$${commercialMetrics.q1.mrrUsd.toLocaleString("en-US")}`,
          `$${commercialMetrics.q2.mrrUsd.toLocaleString("en-US")}`,
        ],
        [
          "Direct AI & Infra COGS",
          `$${commercialMetrics.q1.cogsUsd.toLocaleString("en-US")}`,
          `$${commercialMetrics.q2TotalCogsUsd.toLocaleString("en-US")}`,
        ],
        [
          "Gross Margin %",
          formatPercent(commercialMetrics.q1GrossMarginRate, 1),
          formatPercent(commercialMetrics.q2GrossMarginRate, 1),
        ],
      ],
    },
    tableNote:
      "Fictional P&L numbers. Request line-item COGS attribution across free users, model routing mix, and partner contracts before proposing cuts.",
    taskHeading: "Your turn · 5-minute guide",
    taskQuestions: [
      "Account for the full $50,600 Q2 COGS line by line before blaming overall customer growth.",
      "Separate high-ROI technical routing fixes from commercial pricing/contract restructuring.",
      "Sequence your 30-day recovery plan with exact dollar targets and customer-retention guardrails.",
    ],
    facts: [
      {
        id: "free_tier_burn",
        question: "How much COGS comes from unpaid or free-tier traffic?",
        response: `Uncapped free-tier users triggered automated Pro re-extractions costing $${commercialMetrics.q2.freeTierProRetriesUsd.toLocaleString("en-US")}/month with $0 revenue and < 1.2% free-to-paid conversion.`,
      },
      {
        id: "model_routing_mix",
        question: "Which models process incoming invoices?",
        response: `${commercialMetrics.q2.simpleDocsPct}% of volume (${commercialMetrics.q2.simpleDocsMonthly.toLocaleString("en-US")} clean PDFs/month) goes to a $${commercialMetrics.q2.frontierCostPerDocUsd.toFixed(2)}/doc frontier model ($${commercialMetrics.q2SimpleDocsCogsUsd.toLocaleString("en-US")}/month) even though offline evals show a $${commercialMetrics.q2.flashCostPerDocUsd.toFixed(3)}/doc Flash model ($${commercialMetrics.q2SimpleDocsFlashCogsUsd.toLocaleString("en-US")}/month) hits identical 99.1% accuracy on clean templates.`,
      },
      {
        id: "partner_contracts",
        question: "Are any paid cohorts underwater on their own?",
        response: `Two fixed-fee channel-partner contracts bring $${commercialMetrics.q2.partnerLossContractsMrrUsd.toLocaleString("en-US")}/month MRR while consuming $${commercialMetrics.q2.partnerLossContractsCogsUsd.toLocaleString("en-US")}/month in unthrottled bulk OCR ($${commercialMetrics.partnerNetLossUsd.toLocaleString("en-US")}/month net negative gross profit).`,
      },
      {
        id: "paid_core",
        question: "What does the core self-serve paid base look like?",
        response: `Excluding the two partner contracts and over-routed simple docs, core paid accounts ($102,000 MRR minus partner $8,000 = $94,000 MRR) incur only $${commercialMetrics.q2.corePaidCogsUsd.toLocaleString("en-US")}/month in remaining specialized processing COGS.`,
      },
    ],
    hint: "Decompose $50,600 COGS into $19.6k free-tier burn + $20k over-routed simple docs + $10k underwater partners + $1k core paid.",
    stances: [
      {
        id: "raise_all_prices",
        label: "Raise core paid customer prices by 35% immediately",
        defaultChallengeId: "raise_all_prices",
      },
      {
        id: "cut_ads_freeze",
        label: "Freeze new customer acquisition and wait for model prices to drop",
        defaultChallengeId: "cut_ads_freeze",
      },
      {
        id: "targeted_recovery",
        label: "Cap free-tier Pro burn + route 72% simple docs to Flash + re-price underwater partners",
        defaultChallengeId: "targeted_recovery",
        whenAllFactsRevealed: {
          factIds: ["free_tier_burn", "model_routing_mix", "partner_contracts"],
          challengeId: "recovery_verified",
        },
      },
    ],
    challenges: {
      raise_all_prices:
        "Core self-serve paid accounts are already wildly profitable, while $39.6k of your $50.6k COGS comes from free users and over-routed Flash-eligible templates. Why tax paying customers for internal unit-economics waste?",
      cut_ads_freeze:
        "Freezing growth drops top-line revenue without stopping the $19.6k/month free-tier Pro bleed or $18k/month frontier over-routing. How does stopping acquisition fix existing COGS?",
      targeted_recovery:
        "Routing 250,000 clean PDFs to Flash saves $18k/month immediately, yet one misclassified complex invoice can hurt paid trust. What accuracy guardrail gates that routing switch?",
      recovery_verified:
        "Cutting free Pro burn ($19.6k), routing simple docs to Flash ($18k saved), and sunsetting/re-pricing the -$2k/mo partners restores gross margin above 95% on $102k MRR. Which lever ships Day 1 with zero churn risk?",
    },
    transferQuestion:
      "An AI voice-transcription SaaS doubles revenue in Q3 while gross margin falls from 75% to 48%. Before proposing price hikes, what three COGS buckets and unit-level checks should you inspect first?",
    transferAnchor:
      "Separate unpaid/free abuse and uncached retries, audit model tier mix on simple vs complex audio, and isolate negative-margin enterprise/partner flat contracts against core self-serve cohorts.",
    rubric: {
      measurement:
        "Full $50,600 COGS decomposition ($19.6k free + $20k frontier simple + $10k partner + $1k core) and $18,000/mo Flash routing savings",
      inference:
        "Negative incremental margin (+$36.2k COGS vs +$30k MRR) comes from specific leakage buckets rather than healthy core growth",
      decision:
        "Deploy Flash routing for 72% clean templates (saving $18k/mo with confidence fallback), cap free-tier Pro retries, and renegotiate or sunset the 2 negative-margin partner contracts",
    },
    unsupportedLeap:
      "Blaming core paid growth or raising prices across healthy self-serve customers without decomposing the $50,600 COGS bill into free-tier waste, model over-routing, and negative-margin contracts.",
    reasoningSteps: [
      `Q2 added $${commercialMetrics.incrementalMrrUsd.toLocaleString("en-US")} MRR while COGS jumped $${commercialMetrics.incrementalCogsUsd.toLocaleString("en-US")} ($14,400 -> $${commercialMetrics.q2TotalCogsUsd.toLocaleString("en-US")}), pulling gross margin from ${formatPercent(commercialMetrics.q1GrossMarginRate, 1)} to ${formatPercent(commercialMetrics.q2GrossMarginRate, 1)}.`,
      `Line-item audit accounts for 100% of COGS: $${commercialMetrics.q2.freeTierProRetriesUsd.toLocaleString("en-US")} from $0-revenue free Pro re-extractions, $${commercialMetrics.q2SimpleDocsCogsUsd.toLocaleString("en-US")} from running 250,000 simple PDFs on a $0.08 frontier model, $${commercialMetrics.q2.partnerLossContractsCogsUsd.toLocaleString("en-US")} from two -$2,000/mo underwater partner contracts, and only $${commercialMetrics.q2.corePaidCogsUsd.toLocaleString("en-US")} from remaining core processing.`,
      `Routing clean templates to Flash ($${commercialMetrics.q2.flashCostPerDocUsd.toFixed(3)}/doc at 99.1% accuracy) saves $${commercialMetrics.routingMonthlySavingsUsd.toLocaleString("en-US")}/month with zero revenue impact.`,
      `Adding a free-tier Pro cap (saving $19.6k/mo) and repricing/ending the 2 loss-making partner deals restores gross margin cleanly above 80% (up to ~${formatPercent(commercialMetrics.recoveredGrossMarginRate, 1)} on $${commercialMetrics.recoveredMrrUsd.toLocaleString("en-US")} healthy MRR) without raising core prices.`,
    ],
    defensibleAnswer:
      "Do not raise core paid prices or freeze growth. Decomposing the $50,600 Q2 COGS reveals core paid customers are healthy, while three targeted leaks explain the margin crash: (1) Week 1 — route the 250,000 clean PDFs (72% volume) from the $0.08 frontier model to the $0.008 Flash model (99.1% parity, saving $18,000/month) behind a confidence-score fallback to frontier; (2) Week 1 — cap free-tier automated Pro retries and switch free users to Flash only (saving up to $19,600/month); (3) Week 2–4 — renegotiate usage-based pricing or exit the two negative-margin partner contracts ($8k MRR vs $10k COGS). Together these lift gross margin well above the 80% target while keeping paid acquisition intact.",
    acceptableAlternatives:
      "Introducing a tiered overage addendum for the two partner contracts instead of terminating them outright is equally sound if their volume remains profitable above $0.015/doc.",
  },
];

export const CASE_BY_ID: Readonly<Record<CaseId, CaseSpec>> = {
  "checkout-mix": CASE_SPECS[0],
  "payment-retry": CASE_SPECS[1],
  "duplicate-charge": CASE_SPECS[2],
  "discovery-signal-trap": CASE_SPECS[3],
  "roadmap-binding-constraint": CASE_SPECS[4],
  "ai-eval-launch-gate": CASE_SPECS[5],
  "ai-pricing-packaging": CASE_SPECS[6],
  "strategy-wedge-cannibalization": CASE_SPECS[7],
  "commercial-margin-recovery": CASE_SPECS[8],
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
