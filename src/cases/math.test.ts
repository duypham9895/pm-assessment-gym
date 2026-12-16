import { describe, expect, it } from "vitest";
import { CASE_SPECS, validateCaseCatalog } from "./catalog";
import {
  CASE_FIXTURES,
  computePercentagePointsDelta,
  computeRate,
  deriveCheckoutMetrics,
  deriveDuplicateChargeMetrics,
  deriveRetryMetrics,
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

  it("guards zero and non-finite denominators safely", () => {
    expect(computeRate(10, 0)).toBeNull();
    expect(computeRate(10, -5)).toBeNull();
    expect(computeRate(Number.NaN, 10)).toBeNull();
    expect(computePercentagePointsDelta(null, 0.5)).toBeNull();
    expect(formatPercent(null)).toBe("Unknown");
    expect(formatPercentagePoints(null)).toBe("Unknown");
  });
});
