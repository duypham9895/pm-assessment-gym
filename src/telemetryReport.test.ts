import { describe, expect, it } from "vitest";
import {
  aggregateTelemetryScorecard,
  renderTelemetryScorecardMarkdown,
  type StoredTelemetryEvent,
} from "./telemetryReport";

describe("telemetry scorecard aggregator", () => {
  it("handles empty event streams cleanly in COLLECTING_EVIDENCE state", () => {
    const scorecard = aggregateTelemetryScorecard([]);
    expect(scorecard.totalEvents).toBe(0);
    expect(scorecard.uniqueSessions).toBe(0);
    expect(scorecard.gate1).toEqual({
      targetCompletedLoops: 50,
      targetCtrPercent: 8,
      completedLoopsMet: false,
      ctrMet: false,
      status: "COLLECTING_EVIDENCE",
      remainingLoops: 50,
    });
    expect(renderTelemetryScorecardMarkdown(scorecard, "empty")).toContain("COLLECTING_EVIDENCE");
  });

  it("computes Gate 1 PASS, deduplicated funnel rates, and WTP price anchors", () => {
    const events: StoredTelemetryEvent[] = [];
    for (let i = 1; i <= 50; i += 1) {
      const sid = `sess-${i}`;
      const isCase = i % 2 === 0;
      events.push({
        createdAt: `2026-12-17T01:${String(i % 60).padStart(2, "0")}:00.000Z`,
        eventName: isCase ? "case_start" : "session_start",
        surface: isCase ? "case" : "mcq",
        locale: i <= 35 ? "en" : "vi",
        anonSessionId: sid,
        properties: isCase ? { caseId: "ai-eval-launch-gate" } : { mode: "full_mock" },
      });
      events.push({
        createdAt: `2026-12-17T02:${String(i % 60).padStart(2, "0")}:00.000Z`,
        eventName: isCase ? "case_complete" : "session_complete",
        surface: isCase ? "case" : "mcq",
        locale: i <= 35 ? "en" : "vi",
        anonSessionId: sid,
        properties: isCase ? { caseId: "ai-eval-launch-gate" } : { mode: "full_mock" },
      });
    }

    // 5 sessions clicked Sprint Pass + selected price anchors -> 10% CTR (>= 8%)
    for (let i = 1; i <= 5; i += 1) {
      events.push({
        createdAt: "2026-12-17T03:00:00.000Z",
        eventName: "sprint_pass_interest",
        surface: "results",
        locale: "en",
        anonSessionId: `sess-${i}`,
      });
      events.push({
        createdAt: "2026-12-17T03:01:00.000Z",
        eventName: "sprint_pass_wtp",
        surface: "results",
        locale: "en",
        anonSessionId: `sess-${i}`,
        properties: { priceAnchor: i <= 3 ? "usd_19" : "usd_29" },
      });
    }

    events.push({
      createdAt: "2026-12-17T03:05:00.000Z",
      eventName: "discovery_response",
      surface: "case",
      locale: "vi",
      anonSessionId: "sess-40",
      properties: {
        targetRole: "ai_pm",
        painPoint: "ai_evals_cogs",
        note: "Need more eval gate math drills",
      },
    });
    events.push({
      createdAt: "2026-12-17T03:06:00.000Z",
      eventName: "share_link_create",
      surface: "shared_review",
      locale: "en",
      anonSessionId: "sess-10",
    });

    const scorecard = aggregateTelemetryScorecard(events);
    expect(scorecard.uniqueSessions).toBe(50);
    expect(scorecard.localeBreakdown).toEqual({ en: 35, vi: 15 });
    expect(scorecard.mcqFunnel.starts).toBe(25);
    expect(scorecard.mcqFunnel.completions).toBe(25);
    expect(scorecard.caseFunnel.byCaseId["ai-eval-launch-gate"]).toEqual({
      starts: 25,
      completions: 25,
    });
    expect(scorecard.monetization.completedLoopSessions).toBe(50);
    expect(scorecard.monetization.sprintPassInterestSessions).toBe(5);
    expect(scorecard.monetization.sprintPassCtrPercent).toBe(10);
    expect(scorecard.monetization.wtpByPriceAnchor).toEqual({ usd_19: 3, usd_29: 2 });
    expect(scorecard.gate1).toEqual({
      targetCompletedLoops: 50,
      targetCtrPercent: 8,
      completedLoopsMet: true,
      ctrMet: true,
      status: "PASS",
      remainingLoops: 0,
    });
    expect(scorecard.shareAdoption.linksCreated).toBe(1);
    expect(scorecard.discovery.notes).toEqual(["Need more eval gate math drills"]);
    expect(renderTelemetryScorecardMarkdown(scorecard, "unit")).toContain("usd_19: 3");
  });
});
