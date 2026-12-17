export const CASE_FIXTURES = {
  "checkout-mix": {
    before: { saved: [760, 800] as const, new: [150, 200] as const },
    after: { saved: [380, 400] as const, new: [450, 600] as const },
  },
  "payment-retry": {
    before: { orders: 1000, firstSuccess: 900, retries: 0, retrySuccess: 0 },
    after: { orders: 1000, firstSuccess: 900, retries: 150, retrySuccess: 20 },
    observationHours: 24,
  },
  "duplicate-charge": {
    completedOrders: 10000,
    reportedOrders: 12,
    confirmedDouble: 5,
    holdOnly: 3,
    unresolved: 4,
    confirmedInNewPath: 5,
  },
  "discovery-signal-trap": {
    priorQuarter: { trials: 500, activated: 350, paid: 120 },
    currentQuarter: { trials: 600, activated: 300, paid: 108 },
    exitSurvey: {
      churnedTrials: 492,
      invitedUpmarket: 110,
      respondents: 40,
      missingIntegrationsCount: 22,
    },
  },
  "roadmap-binding-constraint": {
    availableWeeks: 8,
    complianceFullWeeks: 4,
    complianceMandateSliceWeeks: 2,
    erpFullWeeks: 6,
    erpWorkaroundWeeks: 1,
    retentionFixWeeks: 4,
    incidentBufferWeeks: 1,
    penaltyPerMonthUsd: 45000,
    enterpriseRenewalArrUsd: 120000,
    churnedMidMarketAccounts: 24,
    reconciliationChurnedAccounts: 15,
    midMarketMrrUsd: 500,
  },
  "ai-eval-launch-gate": {
    seatPriceUsd: 29,
    baseline: {
      qualityScorePct: 72,
      p95LatencyMs: 1900,
      hallucinationRatePct: 2.0,
      costPerTicketUsd: 0.015,
      monthlyTicketsPerSeat: 400,
    },
    candidate: {
      qualityScorePct: 81,
      p95LatencyMs: 4600,
      hallucinationRatePct: 4.5,
      regulatedHallucinationRatePct: 9.2,
      costPerTicketUsd: 0.065,
      monthlyTicketsPerSeat: 400,
    },
    hybridSimpleShare: 0.7,
  },
  "ai-pricing-packaging": {
    totalAccounts: 1000,
    flatPriceUsd: 49,
    standardAccounts: 900,
    standardAvgRuns: 140,
    powerAccounts: 100,
    powerAvgRuns: 2600,
    costPerRunUsd: 0.04,
    cachedCostPerRunUsd: 0.015,
    includedRuns: 500,
    overagePerRunUsd: 0.05,
  },
  "strategy-wedge-cannibalization": {
    coreAccounts: 120,
    corePriceUsd: 400,
    liteSignups: 60,
    litePriceUsd: 49,
    liteCannibalizedMidMarket: 15,
    coreDowngradeRequests: 18,
    core90DayRetentionPct: 91,
    lite90DayRetentionPct: 42,
  },
  "commercial-margin-recovery": {
    q1: { mrrUsd: 80000, cogsUsd: 14400 },
    q2: {
      mrrUsd: 110000,
      freeTierProRetriesUsd: 19600,
      simpleDocsMonthly: 250000,
      simpleDocsPct: 72,
      frontierCostPerDocUsd: 0.08,
      flashCostPerDocUsd: 0.008,
      partnerLossContractsMrrUsd: 8000,
      partnerLossContractsCogsUsd: 10000,
      corePaidCogsUsd: 1000,
    },
  },
} as const;

export type AttemptPair = readonly [success: number, total: number];

export function computeRate(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return numerator / denominator;
}

export function computePercentagePointsDelta(
  beforeRate: number | null,
  afterRate: number | null
): number | null {
  if (beforeRate === null || afterRate === null) return null;
  return (afterRate - beforeRate) * 100;
}

export function formatPercent(rate: number | null, decimals = 0): string {
  if (rate === null) return "Unknown";
  const pct = rate * 100;
  return `${Number(pct.toFixed(decimals))}%`;
}

export function formatPercentagePoints(deltaPp: number | null, decimals = 0): string {
  if (deltaPp === null) return "Unknown";
  const rounded = Number(deltaPp.toFixed(decimals));
  if (Object.is(rounded, -0)) return "0 percentage points";
  const sign = rounded > 0 ? "+" : "";
  const unit = Math.abs(rounded) === 1 ? "percentage point" : "percentage points";
  return `${sign}${rounded} ${unit}`;
}

export function formatPair([success, total]: AttemptPair): string {
  return `${success.toLocaleString("en-US")} / ${total.toLocaleString("en-US")}`;
}

export function deriveCheckoutMetrics(
  fixture = CASE_FIXTURES["checkout-mix"]
) {
  const beforeTotal: AttemptPair = [
    fixture.before.saved[0] + fixture.before.new[0],
    fixture.before.saved[1] + fixture.before.new[1],
  ];
  const afterTotal: AttemptPair = [
    fixture.after.saved[0] + fixture.after.new[0],
    fixture.after.saved[1] + fixture.after.new[1],
  ];

  const savedBeforeRate = computeRate(fixture.before.saved[0], fixture.before.saved[1]);
  const savedAfterRate = computeRate(fixture.after.saved[0], fixture.after.saved[1]);
  const newBeforeRate = computeRate(fixture.before.new[0], fixture.before.new[1]);
  const newAfterRate = computeRate(fixture.after.new[0], fixture.after.new[1]);

  const combinedBeforeRate = computeRate(beforeTotal[0], beforeTotal[1]);
  const combinedAfterRate = computeRate(afterTotal[0], afterTotal[1]);

  const savedBeforeShare = computeRate(fixture.before.saved[1], beforeTotal[1]);
  const savedAfterShare = computeRate(fixture.after.saved[1], afterTotal[1]);
  const newBeforeShare = computeRate(fixture.before.new[1], beforeTotal[1]);
  const newAfterShare = computeRate(fixture.after.new[1], afterTotal[1]);

  return {
    before: {
      saved: fixture.before.saved,
      new: fixture.before.new,
      total: beforeTotal,
    },
    after: {
      saved: fixture.after.saved,
      new: fixture.after.new,
      total: afterTotal,
    },
    savedBeforeRate,
    savedAfterRate,
    savedDeltaPp: computePercentagePointsDelta(savedBeforeRate, savedAfterRate),
    newBeforeRate,
    newAfterRate,
    newDeltaPp: computePercentagePointsDelta(newBeforeRate, newAfterRate),
    combinedBeforeRate,
    combinedAfterRate,
    combinedDeltaPp: computePercentagePointsDelta(combinedBeforeRate, combinedAfterRate),
    savedBeforeShare,
    savedAfterShare,
    newBeforeShare,
    newAfterShare,
    newShareDeltaPp: computePercentagePointsDelta(newBeforeShare, newAfterShare),
  };
}

export function deriveRetryMetrics(
  fixture = CASE_FIXTURES["payment-retry"]
) {
  const beforeSuccesses = fixture.before.firstSuccess + fixture.before.retrySuccess;
  const beforeAttempts = fixture.before.orders + fixture.before.retries;
  const afterSuccesses = fixture.after.firstSuccess + fixture.after.retrySuccess;
  const afterAttempts = fixture.after.orders + fixture.after.retries;

  const beforePerAttemptRate = computeRate(beforeSuccesses, beforeAttempts);
  const afterPerAttemptRate = computeRate(afterSuccesses, afterAttempts);
  const beforePerOrderRate = computeRate(beforeSuccesses, fixture.before.orders);
  const afterPerOrderRate = computeRate(afterSuccesses, fixture.after.orders);

  return {
    beforeSuccesses,
    beforeAttempts,
    beforeOrders: fixture.before.orders,
    afterSuccesses,
    afterAttempts,
    afterOrders: fixture.after.orders,
    beforePerAttemptRate,
    afterPerAttemptRate,
    perAttemptDeltaPp: computePercentagePointsDelta(beforePerAttemptRate, afterPerAttemptRate),
    beforePerOrderRate,
    afterPerOrderRate,
    perOrderDeltaPp: computePercentagePointsDelta(beforePerOrderRate, afterPerOrderRate),
    observationHours: fixture.observationHours,
  };
}

export function deriveDuplicateChargeMetrics(
  fixture = CASE_FIXTURES["duplicate-charge"],
  pathExposure?: { newPathOrders: number; priorPathOrders: number }
) {
  const categorizedTotal =
    fixture.confirmedDouble + fixture.holdOnly + fixture.unresolved;
  const reportedOrderRate = computeRate(
    fixture.reportedOrders,
    fixture.completedOrders
  );
  const confirmedLowerBoundRate = computeRate(
    fixture.confirmedDouble,
    fixture.completedOrders
  );
  const newPathConfirmedRate = pathExposure
    ? computeRate(fixture.confirmedInNewPath, pathExposure.newPathOrders)
    : null;
  const priorPathConfirmedRate = pathExposure
    ? computeRate(
        Math.max(0, fixture.confirmedDouble - fixture.confirmedInNewPath),
        pathExposure.priorPathOrders
      )
    : null;

  return {
    completedOrders: fixture.completedOrders,
    reportedOrders: fixture.reportedOrders,
    confirmedDouble: fixture.confirmedDouble,
    holdOnly: fixture.holdOnly,
    unresolved: fixture.unresolved,
    categorizedTotal,
    countsReconcile: categorizedTotal === fixture.reportedOrders,
    confirmedInNewPath: fixture.confirmedInNewPath,
    reportedOrderRate,
    confirmedLowerBoundRate,
    newPathConfirmedRate,
    priorPathConfirmedRate,
  };
}

export function deriveDiscoverySignalMetrics(
  fixture = CASE_FIXTURES["discovery-signal-trap"]
) {
  const priorOverallPaidRate = computeRate(
    fixture.priorQuarter.paid,
    fixture.priorQuarter.trials
  );
  const currentOverallPaidRate = computeRate(
    fixture.currentQuarter.paid,
    fixture.currentQuarter.trials
  );
  const priorActivationRate = computeRate(
    fixture.priorQuarter.activated,
    fixture.priorQuarter.trials
  );
  const currentActivationRate = computeRate(
    fixture.currentQuarter.activated,
    fixture.currentQuarter.trials
  );
  const priorPaidGivenActivatedRate = computeRate(
    fixture.priorQuarter.paid,
    fixture.priorQuarter.activated
  );
  const currentPaidGivenActivatedRate = computeRate(
    fixture.currentQuarter.paid,
    fixture.currentQuarter.activated
  );
  const surveyMissingIntegrationsShare = computeRate(
    fixture.exitSurvey.missingIntegrationsCount,
    fixture.exitSurvey.respondents
  );
  const surveyResponseCoverageOfChurn = computeRate(
    fixture.exitSurvey.respondents,
    fixture.exitSurvey.churnedTrials
  );
  const missingIntegrationsShareOfAllChurn = computeRate(
    fixture.exitSurvey.missingIntegrationsCount,
    fixture.exitSurvey.churnedTrials
  );

  return {
    priorQuarter: fixture.priorQuarter,
    currentQuarter: fixture.currentQuarter,
    exitSurvey: fixture.exitSurvey,
    priorOverallPaidRate,
    currentOverallPaidRate,
    overallPaidDeltaPp: computePercentagePointsDelta(
      priorOverallPaidRate,
      currentOverallPaidRate
    ),
    priorActivationRate,
    currentActivationRate,
    activationDeltaPp: computePercentagePointsDelta(
      priorActivationRate,
      currentActivationRate
    ),
    priorPaidGivenActivatedRate,
    currentPaidGivenActivatedRate,
    paidGivenActivatedDeltaPp: computePercentagePointsDelta(
      priorPaidGivenActivatedRate,
      currentPaidGivenActivatedRate
    ),
    surveyMissingIntegrationsShare,
    surveyResponseCoverageOfChurn,
    missingIntegrationsShareOfAllChurn,
  };
}

export function deriveRoadmapConstraintMetrics(
  fixture = CASE_FIXTURES["roadmap-binding-constraint"]
) {
  const requestedTotalWeeks =
    fixture.complianceFullWeeks +
    fixture.erpFullWeeks +
    fixture.retentionFixWeeks;
  const capacityDeficitWeeks = requestedTotalWeeks - fixture.availableWeeks;
  const scopedPlanTotalWeeks =
    fixture.complianceMandateSliceWeeks +
    fixture.retentionFixWeeks +
    fixture.erpWorkaroundWeeks +
    fixture.incidentBufferWeeks;
  const remainingCapacityWeeks = fixture.availableWeeks - scopedPlanTotalWeeks;
  const reconciliationChurnShare = computeRate(
    fixture.reconciliationChurnedAccounts,
    fixture.churnedMidMarketAccounts
  );
  const reconciliationLostMrrUsd =
    fixture.reconciliationChurnedAccounts * fixture.midMarketMrrUsd;
  const reconciliationLostArrUsd = reconciliationLostMrrUsd * 12;

  return {
    ...fixture,
    requestedTotalWeeks,
    capacityDeficitWeeks,
    scopedPlanTotalWeeks,
    remainingCapacityWeeks,
    reconciliationChurnShare,
    reconciliationLostMrrUsd,
    reconciliationLostArrUsd,
  };
}

export function deriveAiEvalGateMetrics(
  fixture = CASE_FIXTURES["ai-eval-launch-gate"]
) {
  const baselineCogsPerSeatUsd =
    fixture.baseline.costPerTicketUsd * fixture.baseline.monthlyTicketsPerSeat;
  const candidateCogsPerSeatUsd =
    fixture.candidate.costPerTicketUsd * fixture.candidate.monthlyTicketsPerSeat;
  const baselineGrossMarginRate = computeRate(
    fixture.seatPriceUsd - baselineCogsPerSeatUsd,
    fixture.seatPriceUsd
  );
  const candidateGrossMarginRate = computeRate(
    fixture.seatPriceUsd - candidateCogsPerSeatUsd,
    fixture.seatPriceUsd
  );
  const hybridCostPerTicketUsd =
    fixture.hybridSimpleShare * fixture.baseline.costPerTicketUsd +
    (1 - fixture.hybridSimpleShare) * fixture.candidate.costPerTicketUsd;
  const hybridCogsPerSeatUsd =
    hybridCostPerTicketUsd * fixture.candidate.monthlyTicketsPerSeat;
  const hybridGrossMarginRate = computeRate(
    fixture.seatPriceUsd - hybridCogsPerSeatUsd,
    fixture.seatPriceUsd
  );

  return {
    ...fixture,
    baselineCogsPerSeatUsd,
    candidateCogsPerSeatUsd,
    baselineGrossMarginRate,
    candidateGrossMarginRate,
    hybridCostPerTicketUsd,
    hybridCogsPerSeatUsd,
    hybridGrossMarginRate,
  };
}

export function deriveAiPricingMetrics(
  fixture = CASE_FIXTURES["ai-pricing-packaging"]
) {
  const flatTotalRevenueUsd = fixture.totalAccounts * fixture.flatPriceUsd;
  const standardCogsPerAccountUsd = fixture.standardAvgRuns * fixture.costPerRunUsd;
  const powerCogsPerAccountUsd = fixture.powerAvgRuns * fixture.costPerRunUsd;
  const standardTotalCogsUsd = fixture.standardAccounts * standardCogsPerAccountUsd;
  const powerTotalCogsUsd = fixture.powerAccounts * powerCogsPerAccountUsd;
  const flatTotalCogsUsd = standardTotalCogsUsd + powerTotalCogsUsd;
  const flatAggregateMarginRate = computeRate(
    flatTotalRevenueUsd - flatTotalCogsUsd,
    flatTotalRevenueUsd
  );
  const powerAccountMarginRate = computeRate(
    fixture.flatPriceUsd - powerCogsPerAccountUsd,
    fixture.flatPriceUsd
  );
  const powerExtraRuns = Math.max(0, fixture.powerAvgRuns - fixture.includedRuns);
  const powerHybridRevenuePerAccountUsd =
    fixture.flatPriceUsd + powerExtraRuns * fixture.overagePerRunUsd;
  const powerCachedCogsPerAccountUsd =
    fixture.powerAvgRuns * fixture.cachedCostPerRunUsd;
  const powerHybridCachedMarginRate = computeRate(
    powerHybridRevenuePerAccountUsd - powerCachedCogsPerAccountUsd,
    powerHybridRevenuePerAccountUsd
  );

  return {
    ...fixture,
    flatTotalRevenueUsd,
    standardCogsPerAccountUsd,
    powerCogsPerAccountUsd,
    standardTotalCogsUsd,
    powerTotalCogsUsd,
    flatTotalCogsUsd,
    flatAggregateMarginRate,
    powerAccountMarginRate,
    powerExtraRuns,
    powerHybridRevenuePerAccountUsd,
    powerCachedCogsPerAccountUsd,
    powerHybridCachedMarginRate,
  };
}

export function deriveStrategyCannibalizationMetrics(
  fixture = CASE_FIXTURES["strategy-wedge-cannibalization"]
) {
  const coreMrrUsd = fixture.coreAccounts * fixture.corePriceUsd;
  const liteMrrUsd = fixture.liteSignups * fixture.litePriceUsd;
  const cannibalizedShareOfLite = computeRate(
    fixture.liteCannibalizedMidMarket,
    fixture.liteSignups
  );
  const perDowngradeMonthlyLossUsd = fixture.corePriceUsd - fixture.litePriceUsd;
  const downgradeRevenueAtRiskUsd =
    fixture.coreDowngradeRequests * perDowngradeMonthlyLossUsd;
  const netMrrImpactIfUnfencedUsd = liteMrrUsd - downgradeRevenueAtRiskUsd;

  return {
    ...fixture,
    coreMrrUsd,
    liteMrrUsd,
    cannibalizedShareOfLite,
    perDowngradeMonthlyLossUsd,
    downgradeRevenueAtRiskUsd,
    netMrrImpactIfUnfencedUsd,
  };
}

export function deriveCommercialMarginMetrics(
  fixture = CASE_FIXTURES["commercial-margin-recovery"]
) {
  const q1GrossMarginRate = computeRate(
    fixture.q1.mrrUsd - fixture.q1.cogsUsd,
    fixture.q1.mrrUsd
  );
  const q2SimpleDocsCogsUsd =
    fixture.q2.simpleDocsMonthly * fixture.q2.frontierCostPerDocUsd;
  const q2SimpleDocsFlashCogsUsd =
    fixture.q2.simpleDocsMonthly * fixture.q2.flashCostPerDocUsd;
  const routingMonthlySavingsUsd =
    q2SimpleDocsCogsUsd - q2SimpleDocsFlashCogsUsd;
  const q2TotalCogsUsd =
    fixture.q2.freeTierProRetriesUsd +
    q2SimpleDocsCogsUsd +
    fixture.q2.partnerLossContractsCogsUsd +
    fixture.q2.corePaidCogsUsd;
  const q2GrossMarginRate = computeRate(
    fixture.q2.mrrUsd - q2TotalCogsUsd,
    fixture.q2.mrrUsd
  );
  const incrementalMrrUsd = fixture.q2.mrrUsd - fixture.q1.mrrUsd;
  const incrementalCogsUsd = q2TotalCogsUsd - fixture.q1.cogsUsd;
  const partnerNetLossUsd =
    fixture.q2.partnerLossContractsCogsUsd -
    fixture.q2.partnerLossContractsMrrUsd;
  const recoveredMrrUsd =
    fixture.q2.mrrUsd - fixture.q2.partnerLossContractsMrrUsd;
  const recoveredCogsUsd =
    q2SimpleDocsFlashCogsUsd + fixture.q2.corePaidCogsUsd;
  const recoveredGrossMarginRate = computeRate(
    recoveredMrrUsd - recoveredCogsUsd,
    recoveredMrrUsd
  );

  return {
    ...fixture,
    q1GrossMarginRate,
    q2SimpleDocsCogsUsd,
    q2SimpleDocsFlashCogsUsd,
    routingMonthlySavingsUsd,
    q2TotalCogsUsd,
    q2GrossMarginRate,
    incrementalMrrUsd,
    incrementalCogsUsd,
    partnerNetLossUsd,
    recoveredMrrUsd,
    recoveredCogsUsd,
    recoveredGrossMarginRate,
  };
}
