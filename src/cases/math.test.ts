import { describe, expect, it } from "vitest";
import { CASE_SPECS, validateCaseCatalog } from "./catalog";
import {
  CASE_FIXTURES,
  computePercentagePointsDelta,
  computeRate,
  deriveAiEvalGateMetrics,
  deriveAiPricingMetrics,
  deriveCheckoutMetrics,
  deriveCommercialMarginMetrics,
  deriveDiscoverySignalMetrics,
  deriveDuplicateChargeMetrics,
  deriveRetryMetrics,
  deriveRoadmapConstraintMetrics,
  deriveStrategyCannibalizationMetrics,
  formatPercent,
  formatPercentagePoints,
} from "./math";

describe("case interview catalog & reference math (T05)", () => {
  it("validates all authored cases without structural errors", () => {
    expect(validateCaseCatalog(CASE_SPECS)).toEqual([]);
  });

  it("derives exact checkout mix shift from raw attempt pairs", () => {
    const metrics = deriveCheckoutMetrics(CASE_FIXTURES["checkout-mix"]);

    expect(metrics.savedBeforeRate).toBeCloseTo(0.95, 6);
    expect(metrics.savedAfterRate).toBeCloseTo(0.95, 6);
    expect(metrics.savedDeltaPp).toBeCloseTo(0, 6);

    expect(metrics.newBeforeRate).toBeCloseTo(0.75, 6);
    expect(metrics.newAfterRate).toBeCloseTo(0.75, 6);
    expect(metrics.newDeltaPp).toBeCloseTo(0, 6);

    expect(metrics.newBeforeShare).toBeCloseTo(0.2, 6);
    expect(metrics.newAfterShare).toBeCloseTo(0.6, 6);
    expect(metrics.newShareDeltaPp).toBeCloseTo(40, 6);

    // Aggregate rate must use sum of successes / sum of attempts (83%), NOT mean(95%, 75%) = 85%
    expect(metrics.combinedBeforeRate).toBeCloseTo(0.91, 6);
    expect(metrics.combinedAfterRate).toBeCloseTo(0.83, 6);
    expect(metrics.combinedDeltaPp).toBeCloseTo(-8, 6);
    expect(formatPercentagePoints(metrics.combinedDeltaPp)).toBe("-8 percentage points");
  });

  it("derives exact payment retry attempt-unit vs order-unit rates", () => {
    const metrics = deriveRetryMetrics(CASE_FIXTURES["payment-retry"]);

    expect(metrics.beforePerAttemptRate).toBeCloseTo(0.9, 6);
    expect(metrics.beforePerOrderRate).toBeCloseTo(0.9, 6);
    expect(metrics.afterSuccesses).toBe(920);
    expect(metrics.afterAttempts).toBe(1150);
    expect(metrics.afterPerAttemptRate).toBeCloseTo(0.8, 6);
    expect(metrics.perAttemptDeltaPp).toBeCloseTo(-10, 6);
    expect(metrics.afterPerOrderRate).toBeCloseTo(0.92, 6);
    expect(metrics.perOrderDeltaPp).toBeCloseTo(2, 6);
  });

  it("derives exact duplicate-charge lower bound and leaves unknown denominators null", () => {
    const unknownPath = deriveDuplicateChargeMetrics(
      CASE_FIXTURES["duplicate-charge"]
    );
    expect(unknownPath.countsReconcile).toBe(true);
    expect(unknownPath.categorizedTotal).toBe(12);
    expect(unknownPath.reportedOrderRate).toBeCloseTo(0.0012, 6);
    expect(unknownPath.confirmedLowerBoundRate).toBeCloseTo(0.0005, 6);
    expect(formatPercent(unknownPath.reportedOrderRate, 2)).toBe("0.12%");
    expect(formatPercent(unknownPath.confirmedLowerBoundRate, 2)).toBe("0.05%");
    expect(unknownPath.newPathConfirmedRate).toBeNull();
    expect(formatPercent(unknownPath.newPathConfirmedRate)).toBe("Unknown");

    const knownPath = deriveDuplicateChargeMetrics(
      CASE_FIXTURES["duplicate-charge"],
      { newPathOrders: 2000, priorPathOrders: 8000 }
    );
    expect(knownPath.newPathConfirmedRate).toBeCloseTo(0.0025, 6);
    expect(knownPath.priorPathConfirmedRate).toBeCloseTo(0, 6);
  });

  it("derives discovery funnel activation drop and survey coverage share accurately", () => {
    const metrics = deriveDiscoverySignalMetrics(
      CASE_FIXTURES["discovery-signal-trap"]
    );
    expect(metrics.priorOverallPaidRate).toBeCloseTo(0.24, 6);
    expect(metrics.currentOverallPaidRate).toBeCloseTo(0.18, 6);
    expect(metrics.overallPaidDeltaPp).toBeCloseTo(-6, 6);
    expect(metrics.priorActivationRate).toBeCloseTo(0.7, 6);
    expect(metrics.currentActivationRate).toBeCloseTo(0.5, 6);
    expect(metrics.activationDeltaPp).toBeCloseTo(-20, 6);
    expect(metrics.currentPaidGivenActivatedRate).toBeCloseTo(0.36, 6);
    expect(metrics.surveyMissingIntegrationsShare).toBeCloseTo(0.55, 6);
    expect(metrics.missingIntegrationsShareOfAllChurn).toBeCloseTo(22 / 492, 6);
  });

  it("derives roadmap capacity deficit, scoped plan total, and compounding MRR bleed", () => {
    const metrics = deriveRoadmapConstraintMetrics(
      CASE_FIXTURES["roadmap-binding-constraint"]
    );
    expect(metrics.requestedTotalWeeks).toBe(14);
    expect(metrics.capacityDeficitWeeks).toBe(6);
    expect(metrics.scopedPlanTotalWeeks).toBe(8);
    expect(metrics.remainingCapacityWeeks).toBe(0);
    expect(metrics.reconciliationChurnShare).toBeCloseTo(0.625, 6);
    expect(metrics.reconciliationLostMrrUsd).toBe(7500);
    expect(metrics.reconciliationLostArrUsd).toBe(90000);
  });

  it("derives AI eval unit economics, pricing margin collapse, strategy cannibalization, and commercial P&L recovery", () => {
    const aiEval = deriveAiEvalGateMetrics(CASE_FIXTURES["ai-eval-launch-gate"]);
    expect(aiEval.baselineCogsPerSeatUsd).toBeCloseTo(6, 6);
    expect(aiEval.candidateCogsPerSeatUsd).toBeCloseTo(26, 6);
    expect(aiEval.candidateGrossMarginRate).toBeCloseTo(3 / 29, 6);
    expect(aiEval.hybridCogsPerSeatUsd).toBeCloseTo(12, 6);
    expect(aiEval.hybridGrossMarginRate).toBeCloseTo(17 / 29, 6);

    const pricing = deriveAiPricingMetrics(CASE_FIXTURES["ai-pricing-packaging"]);
    expect(pricing.flatTotalRevenueUsd).toBe(49000);
    expect(pricing.flatTotalCogsUsd).toBe(15440);
    expect(pricing.powerCogsPerAccountUsd).toBe(104);
    expect(pricing.powerAccountMarginRate).toBeCloseTo(-55 / 49, 6);
    expect(pricing.powerHybridRevenuePerAccountUsd).toBe(154);
    expect(pricing.powerCachedCogsPerAccountUsd).toBe(39);
    expect(pricing.powerHybridCachedMarginRate).toBeCloseTo(115 / 154, 6);

    const strategy = deriveStrategyCannibalizationMetrics(
      CASE_FIXTURES["strategy-wedge-cannibalization"]
    );
    expect(strategy.coreMrrUsd).toBe(48000);
    expect(strategy.liteMrrUsd).toBe(2940);
    expect(strategy.cannibalizedShareOfLite).toBeCloseTo(0.25, 6);
    expect(strategy.downgradeRevenueAtRiskUsd).toBe(6318);
    expect(strategy.netMrrImpactIfUnfencedUsd).toBe(-3378);

    const commercial = deriveCommercialMarginMetrics(
      CASE_FIXTURES["commercial-margin-recovery"]
    );
    expect(commercial.q1GrossMarginRate).toBeCloseTo(0.82, 6);
    expect(commercial.q2TotalCogsUsd).toBe(50600);
    expect(commercial.q2GrossMarginRate).toBeCloseTo(0.54, 6);
    expect(commercial.incrementalMrrUsd).toBe(30000);
    expect(commercial.incrementalCogsUsd).toBe(36200);
    expect(commercial.routingMonthlySavingsUsd).toBe(18000);
    expect(commercial.partnerNetLossUsd).toBe(2000);
    expect(commercial.recoveredGrossMarginRate).toBeCloseTo(99000 / 102000, 6);
  });

  it("guards zero and non-finite denominators safely", () => {
    expect(computeRate(10, 0)).toBeNull();
    expect(computeRate(10, -5)).toBeNull();
    expect(computeRate(Number.NaN, 10)).toBeNull();
    expect(computePercentagePointsDelta(null, 0.5)).toBeNull();
    expect(formatPercent(null)).toBe("Unknown");
    expect(formatPercentagePoints(null)).toBe("Unknown");
  });
});
