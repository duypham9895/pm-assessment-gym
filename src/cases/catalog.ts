import {
  deriveCheckoutMetrics,
  deriveDiscoverySignalMetrics,
  deriveDuplicateChargeMetrics,
  deriveRetryMetrics,
  deriveRoadmapConstraintMetrics,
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
const discoveryMetrics = deriveDiscoverySignalMetrics();
const roadmapMetrics = deriveRoadmapConstraintMetrics();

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
];

export const CASE_BY_ID: Readonly<Record<CaseId, CaseSpec>> = {
  "checkout-mix": CASE_SPECS[0],
  "payment-retry": CASE_SPECS[1],
  "duplicate-charge": CASE_SPECS[2],
  "discovery-signal-trap": CASE_SPECS[3],
  "roadmap-binding-constraint": CASE_SPECS[4],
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
