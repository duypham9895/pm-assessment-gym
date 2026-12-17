export type StoredTelemetryEvent = {
  createdAt: string;
  eventName: string;
  surface: string;
  locale: string;
  anonSessionId: string;
  properties?: Record<string, string | number>;
};

export type TelemetryScorecard = {
  totalEvents: number;
  uniqueSessions: number;
  windowStart: string | null;
  windowEnd: string | null;
  localeBreakdown: {
    en: number;
    vi: number;
  };
  mcqFunnel: {
    starts: number;
    completions: number;
    completionRatePercent: number;
    weakestDrillClicks: number;
    drillFollowThroughPercent: number;
  };
  caseFunnel: {
    starts: number;
    completions: number;
    completionRatePercent: number;
    byCaseId: Record<string, { starts: number; completions: number }>;
  };
  shareAdoption: {
    packetCopies: number;
    linksCreated: number;
    linksRevoked: number;
  };
  discovery: {
    totalResponses: number;
    byTargetRole: Record<string, number>;
    byPainPoint: Record<string, number>;
    notes: string[];
  };
  monetization: {
    completedLoopSessions: number;
    sprintPassInterestSessions: number;
    sprintPassCtrPercent: number;
    wtpByPriceAnchor: Record<string, number>;
  };
  gate1: {
    targetCompletedLoops: 50;
    targetCtrPercent: 8;
    completedLoopsMet: boolean;
    ctrMet: boolean;
    status: "PASS" | "COLLECTING_EVIDENCE";
    remainingLoops: number;
  };
};

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function ratioPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return roundOneDecimal((numerator / denominator) * 100);
}

function incrementCount(map: Record<string, number>, key: string): void {
  map[key] = (map[key] ?? 0) + 1;
}

function sortCountMap(map: Record<string, number>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(map).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  );
}

export function aggregateTelemetryScorecard(
  events: readonly StoredTelemetryEvent[]
): TelemetryScorecard {
  const allSessions = new Set<string>();
  const enSessions = new Set<string>();
  const viSessions = new Set<string>();
  const mcqStartSessions = new Set<string>();
  const mcqCompleteSessions = new Set<string>();
  const weakestDrillSessions = new Set<string>();
  const caseStartSessions = new Set<string>();
  const caseCompleteSessions = new Set<string>();
  const completedLoopSessions = new Set<string>();
  const sprintInterestSessions = new Set<string>();

  const byCaseId: Record<string, { starts: number; completions: number }> = {};
  const byTargetRole: Record<string, number> = {};
  const byPainPoint: Record<string, number> = {};
  const wtpByPriceAnchor: Record<string, number> = {};
  const notes: string[] = [];

  let packetCopies = 0;
  let linksCreated = 0;
  let linksRevoked = 0;
  let totalResponses = 0;
  let windowStart: string | null = null;
  let windowEnd: string | null = null;

  for (const event of events) {
    if (event.createdAt) {
      if (!windowStart || event.createdAt < windowStart) {
        windowStart = event.createdAt;
      }
      if (!windowEnd || event.createdAt > windowEnd) {
        windowEnd = event.createdAt;
      }
    }

    const sessionId = event.anonSessionId;
    if (sessionId) {
      allSessions.add(sessionId);
      if (event.locale === "en") enSessions.add(sessionId);
      if (event.locale === "vi") viSessions.add(sessionId);
    }

    const props = event.properties ?? {};

    switch (event.eventName) {
      case "session_start":
        if (sessionId) mcqStartSessions.add(sessionId);
        break;
      case "session_complete":
        if (sessionId) {
          mcqCompleteSessions.add(sessionId);
          completedLoopSessions.add(sessionId);
        }
        break;
      case "weakest_drill_click":
        if (sessionId) weakestDrillSessions.add(sessionId);
        break;
      case "case_start": {
        if (sessionId) caseStartSessions.add(sessionId);
        const caseId = typeof props.caseId === "string" ? props.caseId : "";
        if (caseId) {
          byCaseId[caseId] ??= { starts: 0, completions: 0 };
          byCaseId[caseId].starts += 1;
        }
        break;
      }
      case "case_complete": {
        if (sessionId) {
          caseCompleteSessions.add(sessionId);
          completedLoopSessions.add(sessionId);
        }
        const caseId = typeof props.caseId === "string" ? props.caseId : "";
        if (caseId) {
          byCaseId[caseId] ??= { starts: 0, completions: 0 };
          byCaseId[caseId].completions += 1;
        }
        break;
      }
      case "share_packet_copy":
        packetCopies += 1;
        break;
      case "share_link_create":
        linksCreated += 1;
        break;
      case "share_link_revoke":
        linksRevoked += 1;
        break;
      case "discovery_response": {
        totalResponses += 1;
        if (typeof props.targetRole === "string" && props.targetRole) {
          incrementCount(byTargetRole, props.targetRole);
        }
        if (typeof props.painPoint === "string" && props.painPoint) {
          incrementCount(byPainPoint, props.painPoint);
        }
        if (typeof props.note === "string" && props.note.trim()) {
          notes.push(props.note.trim());
        }
        break;
      }
      case "sprint_pass_interest":
        if (sessionId) sprintInterestSessions.add(sessionId);
        break;
      case "sprint_pass_wtp":
        if (sessionId) sprintInterestSessions.add(sessionId);
        if (typeof props.priceAnchor === "string" && props.priceAnchor) {
          incrementCount(wtpByPriceAnchor, props.priceAnchor);
        }
        break;
      default:
        break;
    }
  }

  const completedLoopsCount = completedLoopSessions.size;
  const sprintInterestCount = sprintInterestSessions.size;
  const sprintPassCtrPercent = ratioPercent(sprintInterestCount, completedLoopsCount);
  const completedLoopsMet = completedLoopsCount >= 50;
  const ctrMet = sprintPassCtrPercent >= 8;

  return {
    totalEvents: events.length,
    uniqueSessions: allSessions.size,
    windowStart,
    windowEnd,
    localeBreakdown: {
      en: enSessions.size,
      vi: viSessions.size,
    },
    mcqFunnel: {
      starts: mcqStartSessions.size,
      completions: mcqCompleteSessions.size,
      completionRatePercent: ratioPercent(mcqCompleteSessions.size, mcqStartSessions.size),
      weakestDrillClicks: weakestDrillSessions.size,
      drillFollowThroughPercent: ratioPercent(
        weakestDrillSessions.size,
        mcqCompleteSessions.size
      ),
    },
    caseFunnel: {
      starts: caseStartSessions.size,
      completions: caseCompleteSessions.size,
      completionRatePercent: ratioPercent(caseCompleteSessions.size, caseStartSessions.size),
      byCaseId,
    },
    shareAdoption: {
      packetCopies,
      linksCreated,
      linksRevoked,
    },
    discovery: {
      totalResponses,
      byTargetRole: sortCountMap(byTargetRole),
      byPainPoint: sortCountMap(byPainPoint),
      notes: notes.slice(-15),
    },
    monetization: {
      completedLoopSessions: completedLoopsCount,
      sprintPassInterestSessions: sprintInterestCount,
      sprintPassCtrPercent,
      wtpByPriceAnchor: sortCountMap(wtpByPriceAnchor),
    },
    gate1: {
      targetCompletedLoops: 50,
      targetCtrPercent: 8,
      completedLoopsMet,
      ctrMet,
      status: completedLoopsMet && ctrMet ? "PASS" : "COLLECTING_EVIDENCE",
      remainingLoops: Math.max(0, 50 - completedLoopsCount),
    },
  };
}

export function renderTelemetryScorecardMarkdown(
  scorecard: TelemetryScorecard,
  sourceLabel = "telemetry"
): string {
  const roleLines = Object.entries(scorecard.discovery.byTargetRole)
    .map(([role, count]) => `- ${role}: ${count}`)
    .join("\n");
  const gapLines = Object.entries(scorecard.discovery.byPainPoint)
    .map(([gap, count]) => `- ${gap}: ${count}`)
    .join("\n");
  const wtpLines = Object.entries(scorecard.monetization.wtpByPriceAnchor)
    .map(([anchor, count]) => `- ${anchor}: ${count}`)
    .join("\n");
  const caseLines = Object.entries(scorecard.caseFunnel.byCaseId)
    .map(([caseId, counts]) => `- ${caseId}: ${counts.starts} starts -> ${counts.completions} completions`)
    .join("\n");

  return `# PM Bench Telemetry Scorecard (${sourceLabel})

- **Events:** ${scorecard.totalEvents} across ${scorecard.uniqueSessions} unique sessions (EN: ${scorecard.localeBreakdown.en}, VI: ${scorecard.localeBreakdown.vi})
- **Gate 1 Status:** \`${scorecard.gate1.status}\` (${scorecard.monetization.completedLoopSessions}/50 completed loops, ${scorecard.monetization.sprintPassCtrPercent}% Sprint Pass CTR vs >= 8% target)

## Funnels
- **MCQ:** ${scorecard.mcqFunnel.starts} starts -> ${scorecard.mcqFunnel.completions} completions (${scorecard.mcqFunnel.completionRatePercent}%), ${scorecard.mcqFunnel.weakestDrillClicks} weakest-drill clicks (${scorecard.mcqFunnel.drillFollowThroughPercent}%)
- **Cases:** ${scorecard.caseFunnel.starts} starts -> ${scorecard.caseFunnel.completions} completions (${scorecard.caseFunnel.completionRatePercent}%)
${caseLines || "- No per-case runs yet"}
- **Share Loop:** ${scorecard.shareAdoption.packetCopies} copies, ${scorecard.shareAdoption.linksCreated} hosted links created, ${scorecard.shareAdoption.linksRevoked} revoked

## Discovery & Monetization
- **Discovery Responses:** ${scorecard.discovery.totalResponses}
${roleLines || "- No role signals yet"}
${gapLines ? `\n**Top Pain Points**\n${gapLines}` : ""}
${wtpLines ? `\n**Sprint Pass WTP Price Anchors**\n${wtpLines}` : "\n- No WTP price-anchor votes yet"}
`;
}
