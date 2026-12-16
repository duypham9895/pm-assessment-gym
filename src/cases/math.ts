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
