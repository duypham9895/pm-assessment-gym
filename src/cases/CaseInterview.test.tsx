import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { QUESTIONS } from "../questions";
import { saveActiveSessionSnapshot } from "../storage";
import { CASE_BY_ID, CASE_SPECS } from "./catalog";
import { CASE_COPY } from "./messages";
import { CASE_STORAGE_KEY, resetInMemoryCaseStorageForTests } from "./storage";
import { SPRINT_PASS_STORAGE_KEY } from "../sprintPassClient";

function renderAt(path: string) {
  window.history.pushState({}, "", path);
  return render(<App />);
}

afterEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  resetInMemoryCaseStorageForTests();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("Case Interview end-to-end flows (T01-T09)", () => {
  it("enters from Home, handles case routes, trailing slash, invalid slugs, and titles (T01)", async () => {
    const user = userEvent.setup();
    renderAt("/");

    await user.click(screen.getByRole("button", { name: "Case Interview" }));
    expect(window.location.pathname).toBe("/case-interview");
    expect(document.title).toBe("Case Interview | PM Bench");
    expect(screen.getByRole("heading", { level: 1, name: "Case Interview" })).toBeInTheDocument();

    const firstViewButton = screen.getAllByRole("button", { name: "View case" })[0];
    await user.click(firstViewButton);
    expect(window.location.pathname).toBe("/case-interview/checkout-mix");
    expect(document.title).toBe("Should we roll back checkout? · Case Interview | PM Bench");

    const invalid = renderAt("/case-interview/nonexistent-case");
    expect(window.location.pathname).toBe("/case-interview");
    expect(screen.getByText(CASE_COPY.unknownCase)).toBeInTheDocument();
    invalid.unmount();

    renderAt("/case-interview/payment-retry/");
    expect(window.location.pathname).toBe("/case-interview/payment-retry");
    expect(
      screen.getByRole("heading", { level: 1, name: "Should we disable retries?" })
    ).toBeInTheDocument();
  });

  it("enforces hidden fact gates in Case B & Case C and focuses repeated fact requests (T02)", async () => {
    const user = userEvent.setup();
    renderAt("/case-interview/payment-retry");

    // Brief must not expose unrevealed numbers or future answers
    expect(document.body.textContent).not.toContain("920");
    expect(document.body.textContent).not.toContain("1,150");
    expect(document.body.textContent).not.toContain("How often can the same order");

    await user.click(screen.getByRole("button", { name: "Start case" }));

    // Initial investigate must still hide 920 and 1,150 until requested
    expect(document.body.textContent).not.toContain("920");
    expect(document.body.textContent).not.toContain("1,150");

    const defBtn = screen.getByRole("button", {
      name: /How is dashboard success defined\?/i,
    });
    await user.click(defBtn);
    await user.click(defBtn);

    const revealedCards = screen.getAllByText(
      "Successful payment attempts divided by all attempts, including retries."
    );
    expect(revealedCards).toHaveLength(1);

    // Case C hides 10,000 and 5/3/4 counts initially
    const dup = renderAt("/case-interview/duplicate-charge");
    expect(dup.container.textContent).not.toContain("10,000");
    dup.unmount();
  });

  it("completes checkout end-to-end with validation, self-review quote guard, and persistence (T04, T06, T07)", async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt("/case-interview/checkout-mix");

    await user.click(screen.getByRole("button", { name: "Start case" }));

    // Empty submit and missing stance guard
    await user.click(screen.getByRole("button", { name: "Submit recommendation" }));
    expect(screen.getByRole("alert")).toHaveTextContent(CASE_COPY.noStance);

    await user.click(screen.getByLabelText("Keep the incident open"));
    await user.click(screen.getByRole("button", { name: "Submit recommendation" }));
    expect(screen.getByRole("alert")).toHaveTextContent(CASE_COPY.emptyAnswer);

    // Draft survives across fact request and hint
    const initialInput = screen.getByLabelText("Your recommendation");
    await user.type(
      initialInput,
      "Saved stayed at 95% and new stayed at 75%. Keep incident open and check saved-card eligibility."
    );
    await user.click(
      screen.getByRole("button", { name: /Can we check saved-card visibility\?/i })
    );
    await user.click(screen.getByRole("button", { name: "Get a hint" }));
    expect(initialInput).toHaveValue(
      "Saved stayed at 95% and new stayed at 75%. Keep incident open and check saved-card eligibility."
    );

    await user.click(screen.getByRole("button", { name: "Submit recommendation" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Defend and revise" })
    ).toBeInTheDocument();

    // Refresh preserves revise stage and draft
    await user.type(
      screen.getByLabelText("Revised recommendation"),
      "Pause rollout while verifying saved-card visibility on the new version."
    );
    unmount();

    const remounted = renderAt("/case-interview/checkout-mix");
    expect(screen.getByLabelText("Revised recommendation")).toHaveValue(
      "Pause rollout while verifying saved-card visibility on the new version."
    );

    await user.click(screen.getByRole("button", { name: "Submit revision" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Transfer question" })
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText("Your transfer response"),
      "Inspect device mix change between mobile and desktop before blaming the redesign."
    );
    await user.click(screen.getByRole("button", { name: "Submit response" }));

    expect(
      screen.getByRole("heading", { level: 2, name: "Decision before and after" })
    ).toBeInTheDocument();
    expect(screen.getByText("One defensible answer")).toBeInTheDocument();
    expect(screen.getAllByText("Source: Self-review").length).toBeGreaterThanOrEqual(1);

    // Hint was taken in investigate, so measurement independent option is disabled
    const measurementSelect = screen.getByLabelText(
      "Self-rating for Measurement & unit"
    ) as HTMLSelectElement;
    const indepOption = within(measurementSelect).getByRole("option", {
      name: /Demonstrated independently/i,
    }) as HTMLOptionElement;
    expect(indepOption.disabled).toBe(true);

    // Reject fabricated quote on Inference without wiping draft
    const inferenceSelect = screen.getByLabelText(
      "Self-rating for Causal & inference limits"
    );
    await user.selectOptions(inferenceSelect, "independent");
    await user.type(
      screen.getByLabelText("Supporting passage from initial response"),
      "Fabricated non-existent quote"
    );
    await user.click(screen.getAllByRole("button", { name: "Save rating" })[0]);
    expect(screen.getByRole("alert")).toHaveTextContent(
      CASE_COPY.invalidQuoteMissingFromSource
    );

    // Refresh on review returns cleanly to Brief with Review button available
    remounted.unmount();
    renderAt("/case-interview/checkout-mix");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    const reviewBtn = screen.getByRole("button", { name: "Review" });
    await user.click(reviewBtn);
    expect(
      screen.getByRole("heading", { level: 2, name: "Decision before and after" })
    ).toBeInTheDocument();
  });

  it("handles Vietnamese input, inert literal markup, and MCQ isolation (T08, T09)", async () => {
    const user = userEvent.setup();

    // Seed an active timed Full Mock snapshot before visiting Case Interview
    const mockQuestions = QUESTIONS.slice(0, 21);
    const savedAt = "2026-05-24T01:00:00.000Z";
    saveActiveSessionSnapshot({
      version: 1,
      routePath: "/full-mock/exam",
      savedAt,
      remainingSeconds: 1700,
      confidenceDrafts: {},
      session: {
        id: "session-keep",
        mode: "full_mock",
        feedbackMode: "exam",
        startedAt: "2026-05-24T00:55:00.000Z",
        timeLimitSeconds: 1800,
        questionIds: mockQuestions.map((q) => q.id),
        answers: {},
        currentQuestionIndex: 0,
      },
    });

    const { container } = renderAt("/case-interview/checkout-mix");
    await user.click(screen.getByRole("button", { name: "Start case" }));

    const answerBox = screen.getByLabelText("Your recommendation");
    const viAndMarkup =
      "Giữ sự cố mở để kiểm tra <script>window.__xss=1</script> hiển thị thẻ đã lưu.";
    fireEvent.change(answerBox, { target: { value: viAndMarkup } });

    // Typing MCQ shortcut keys '1', '?', or ArrowRight inside case view must not trigger MCQ UI
    await user.type(answerBox, " 123?");
    fireEvent.keyDown(window, { key: "?", code: "Slash", shiftKey: true });
    expect(
      screen.queryByRole("dialog", { name: "Keyboard shortcuts" })
    ).not.toBeInTheDocument();

    // Literal markup rendered inert
    expect(container.querySelector("script")).toBeNull();
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();

    // Timed MCQ snapshot in localStorage stays completely intact with original savedAt & remainingSeconds
    const persistedTimed = JSON.parse(
      window.localStorage.getItem("pm-assessment-active-session-v1")!
    );
    expect(persistedTimed.savedAt).toBe(savedAt);
    expect(persistedTimed.remainingSeconds).toBe(1700);
    expect(window.location.search).toBe("");
    expect(window.sessionStorage.getItem(CASE_STORAGE_KEY)).toContain("Giữ sự cố mở");
  });

  it("supports new Senior PM cases and post-run DiscoveryPulsePanel in EN and VI", async () => {
    const user = userEvent.setup();
    const libView = renderAt("/case-interview");

    expect(
      screen.getByRole("heading", { level: 3, name: "Should we build Jira sync to fix trial conversion?" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Which Q1 roadmap bets survive an 8-week ceiling?" })
    ).toBeInTheDocument();
    libView.unmount();

    const { unmount } = renderAt("/case-interview/roadmap-binding-constraint");
    expect(document.body.textContent).not.toContain("$7,500/month");

    await user.click(screen.getByRole("button", { name: "Start case" }));
    await user.click(
      screen.getByRole("button", {
        name: /How much mid-market churn ties directly to invoice reconciliation\?/i,
      })
    );
    expect(document.body.textContent).toContain("$7,500/month");

    await user.click(
      screen.getByLabelText("Slice mandate (2w) + ERP export (1w) + reconciliation (4w) + 1w buffer")
    );
    await user.type(
      screen.getByLabelText("Your recommendation"),
      "Prioritize 2w cryptogram mandate, 1w GL export, 4w reconciliation fix, and 1w buffer."
    );
    await user.click(screen.getByRole("button", { name: "Submit recommendation" }));
    await user.type(
      screen.getByLabelText("Revised recommendation"),
      "Hold full two-way ERP sync to Q2 unless signed conditional enterprise deals expand."
    );
    await user.click(screen.getByRole("button", { name: "Submit revision" }));
    await user.click(screen.getByRole("button", { name: "Skip this question" }));

    expect(
      screen.getByRole("heading", { level: 2, name: "Calibration feedback & upcoming tools" })
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Target role"), "senior_pm");
    await user.selectOptions(
      screen.getByLabelText("Hardest interview gap right now"),
      "roadmap_prioritization"
    );
    await user.type(
      screen.getByLabelText("Optional note (no personal or company data)"),
      "Loved the capacity constraint math."
    );
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(
      screen.getByText("Saved. Thank you for shaping the next case pack.")
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Preview Sprint Pass ($19 / 14 days)" })
    );
    expect(
      screen.getByText(/Early-access interest recorded/i)
    ).toBeInTheDocument();

    // Switch to Vietnamese live and verify localized state persistence
    await user.click(screen.getByRole("button", { name: "Tiếng Việt" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Góp ý lộ trình luyện tập & công cụ sắp mở" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Đã ghi nhận. Cảm ơn bạn đã góp ý cho bộ case tiếp theo.")
    ).toBeInTheDocument();
    unmount();
  });

  it("renders all 9 bilingual cases and handles AI rubric suggestion 503 fallback and 200 apply flow", async () => {
    const user = userEvent.setup();
    const libView = renderAt("/case-interview");

    expect(CASE_SPECS).toHaveLength(9);
    for (const spec of CASE_SPECS) {
      expect(
        screen.getByRole("heading", { level: 3, name: spec.title })
      ).toBeInTheDocument();
    }
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Should we ship the +9pt higher-accuracy AI support model?",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "How should we re-price an unlimited $49 AI plan bleeding margin?",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Should we scale our $49 Lite tier after 60 rapid signups?",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "MRR grew +$30k while gross margin fell 28pts — what do you cut?",
      })
    ).toBeInTheDocument();
    expect(CASE_BY_ID["ai-eval-launch-gate"]).toBeDefined();
    libView.unmount();

    const initialDraft =
      "Prioritize 2w cryptogram mandate, 1w GL export, 4w reconciliation fix, and 1w buffer.";
    const revisionDraft =
      "Hold full two-way ERP sync to Q2 unless signed conditional enterprise deals expand.";

    let evalMode: "disabled" | "ok" = "disabled";
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof Request ? input.url : "";
      if (url.includes("/api/case-evaluate")) {
        if (evalMode === "disabled") {
          return new Response(JSON.stringify({ ok: false, code: "ai_disabled" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(
          JSON.stringify({
            ok: true,
            model: "google/gemini-3-flash",
            estimatedCostUsd: 0.0019,
            fabricatedQuotesRejected: 0,
            ratings: {
              measurement: {
                level: "independent",
                origin: "model_suggestion",
                evidence: {
                  source: "initial",
                  quote: initialDraft,
                },
              },
            },
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
      return new Response(JSON.stringify({ ok: true, stored: false }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      });
    });

    renderAt("/case-interview/roadmap-binding-constraint");
    await user.click(screen.getByRole("button", { name: "Start case" }));
    await user.click(
      screen.getByLabelText("Slice mandate (2w) + ERP export (1w) + reconciliation (4w) + 1w buffer")
    );
    await user.type(screen.getByLabelText("Your recommendation"), initialDraft);
    await user.click(screen.getByRole("button", { name: "Submit recommendation" }));
    await user.type(screen.getByLabelText("Revised recommendation"), revisionDraft);
    await user.click(screen.getByRole("button", { name: "Submit revision" }));
    await user.click(screen.getByRole("button", { name: "Skip this question" }));

    await user.click(screen.getByRole("button", { name: "Get AI rubric suggestion" }));
    expect(screen.getByText(CASE_COPY.aiFallback)).toBeInTheDocument();
    expect(
      screen.getByText("Guided mode is available. Your answer is still here.")
    ).toBeInTheDocument();

    evalMode = "ok";
    await user.click(screen.getByRole("button", { name: "Get AI rubric suggestion" }));
    expect(
      screen.getByText("AI suggestion · Demonstrated independently")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Apply suggestion" }));
    expect(
      screen.getByText("Saved: Demonstrated independently (AI suggestion)")
    ).toBeInTheDocument();
    expect(window.sessionStorage.getItem(CASE_STORAGE_KEY)).toContain("model_suggestion");
  });

  it("records Sprint Pass WTP feedback, persists pass code in sessionStorage, and pre-fills CaseReviewPanel", async () => {
    const user = userEvent.setup();
    const telemetryCalls: Array<{ eventName?: string; properties?: Record<string, string> }> = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
      if (typeof init?.body === "string") {
        try {
          telemetryCalls.push(JSON.parse(init.body));
        } catch {
          // ignore malformed test payload
        }
      }
      return new Response(JSON.stringify({ ok: true, stored: false }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      });
    });

    const firstRun = renderAt("/case-interview/roadmap-binding-constraint");
    await user.click(screen.getByRole("button", { name: "Start case" }));
    await user.click(
      screen.getByLabelText("Slice mandate (2w) + ERP export (1w) + reconciliation (4w) + 1w buffer")
    );
    await user.type(
      screen.getByLabelText("Your recommendation"),
      "Prioritize 2w cryptogram mandate, 1w GL export, 4w reconciliation fix, and 1w buffer."
    );
    await user.click(screen.getByRole("button", { name: "Submit recommendation" }));
    await user.type(
      screen.getByLabelText("Revised recommendation"),
      "Gate two-way ERP sync behind signed enterprise annual commitments."
    );
    await user.click(screen.getByRole("button", { name: "Submit revision" }));
    await user.click(screen.getByRole("button", { name: "Skip this question" }));

    await user.click(
      screen.getByRole("button", { name: "Preview Sprint Pass ($19 / 14 days)" })
    );
    await user.click(screen.getByRole("button", { name: "$19 / 14d" }));
    expect(screen.getByText("Price feedback noted anonymously.")).toBeInTheDocument();
    expect(telemetryCalls).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventName: "sprint_pass_wtp",
          properties: expect.objectContaining({ priceAnchor: "usd_19" }),
        }),
      ])
    );

    await user.type(
      screen.getByLabelText("Already have a Concierge pass code?"),
      "sp1.demo.token"
    );
    await user.click(screen.getByRole("button", { name: "Save pass code" }));
    expect(screen.getByText("Pass code saved for Case Review in this tab.")).toBeInTheDocument();
    expect(window.sessionStorage.getItem(SPRINT_PASS_STORAGE_KEY)).toBe("sp1.demo.token");
    firstRun.unmount();

    const evalGateRun = renderAt("/case-interview/ai-eval-launch-gate");
    await user.click(screen.getByRole("button", { name: "Start case" }));
    await user.click(
      screen.getByLabelText("Route only 30% complex non-regulated tickets with grounded RAG + fallback")
    );
    await user.type(
      screen.getByLabelText("Your recommendation"),
      "Compute $26 COGS on $29 seat -> 10.3% gross margin, so route only 30% complex tickets with Flash fallback."
    );
    await user.click(screen.getByRole("button", { name: "Submit recommendation" }));
    await user.type(
      screen.getByLabelText("Revised recommendation"),
      "Exclude regulated fintech/healthcare until RAG grounding passes citation evals and enforce 3,200ms timeout fallback."
    );
    await user.click(screen.getByRole("button", { name: "Submit revision" }));
    await user.click(screen.getByRole("button", { name: "Skip this question" }));

    expect(screen.getByLabelText("Sprint Pass code (optional)")).toHaveValue("sp1.demo.token");
    evalGateRun.unmount();
  });
});
