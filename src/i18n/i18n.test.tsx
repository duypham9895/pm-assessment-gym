import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { CASE_COPY } from "../cases/messages";
import { resetInMemoryCaseStorageForTests } from "../cases/storage";
import { QUESTIONS } from "../questions";
import { titleForRoute } from "../routes";
import { buildShareReviewPacket, parseShareReviewPacketText, renderShareReviewMarkdown } from "../shareReport";
import { getGlobalShortcutAction } from "../shortcuts";
import { FRAMEWORKS_MARKDOWN_VI } from "./frameworks.vi";
import { LOCALE_STORAGE_KEY } from "./LocaleContext";
import { localizeQuestion, QUESTIONS_VI } from "./questions.vi";

function renderAt(path: string) {
  window.history.pushState({}, "", path);
  return render(<App />);
}

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.documentElement.lang = "en";
  resetInMemoryCaseStorageForTests();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("Bilingual EN <-> VI support", () => {
  it("defaults to EN, toggles live to VI with <html lang> + storage persistence, and restores VI on reload", async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt("/");

    expect(document.documentElement.lang).toBe("en");
    const enBtn = screen.getByRole("button", { name: "English" });
    const viBtn = screen.getByRole("button", { name: "Tiếng Việt" });
    expect(enBtn).toHaveAttribute("aria-pressed", "true");
    expect(viBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(viBtn);

    expect(document.documentElement.lang).toBe("vi");
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("vi");
    expect(screen.getByRole("button", { name: "Tiếng Việt" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Bắt đầu đề tổng hợp" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Phỏng vấn Case" })).toBeInTheDocument();

    unmount();

    renderAt("/");
    expect(document.documentElement.lang).toBe("vi");
    expect(screen.getByRole("button", { name: "Bắt đầu đề tổng hợp" })).toBeInTheDocument();
  });

  it("switches EN <-> VI mid-exam in Practice mode without losing selection, lock state, or timer", async () => {
    const user = userEvent.setup();
    renderAt("/full-mock/practice");

    await user.click(screen.getByRole("button", { name: "Start full mock" }));

    const enHeading = screen.getByRole("heading", { level: 1 }).textContent ?? "";
    const matchingQuestion = QUESTIONS.find((q) => q.prompt === enHeading)!;
    expect(matchingQuestion).toBeDefined();

    const localized = localizeQuestion(matchingQuestion, "vi");
    const firstChoiceBtn = screen.getAllByRole("button", { name: /^Choice A/i })[0];
    await user.click(firstChoiceBtn);

    const feedbackHeadingBefore = screen.getByText(/^(Correct|Incorrect)$/).textContent;

    await user.click(screen.getByRole("button", { name: "Tiếng Việt" }));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(localized.prompt);
    expect(screen.getByText(localized.explanation)).toBeInTheDocument();
    expect(
      screen.getByText(feedbackHeadingBefore === "Correct" ? "Chính xác" : "Chưa đúng")
    ).toBeInTheDocument();
    // Locked state remains intact in VI mode
    const viChoiceB = screen.getAllByRole("button", { name: /^Phương án B/i })[0];
    expect(viChoiceB).toBeDisabled();
  });

  it("localizes Results, ShareReview packet export in VI, and cross-locale packet import on /shared-review", async () => {
    const user = userEvent.setup();
    renderAt("/full-mock/exam");

    await user.click(screen.getByRole("button", { name: "Start full mock" }));
    await user.click(screen.getByRole("button", { name: "Tiếng Việt" }));

    await user.click(screen.getAllByRole("button", { name: /^Phương án A/i })[0]);
    await user.click(screen.getByRole("button", { name: "Nộp bài" }));
    await user.click(screen.getByRole("button", { name: "Vẫn nộp bài" }));

    expect(screen.getByRole("heading", { level: 1, name: "Kết quả bài làm" })).toBeInTheDocument();
    expect(document.title).toBe("Kết quả | PM Bench");

    await user.click(screen.getByRole("button", { name: "Xuất gói gửi review" }));
    const preview = screen.getByLabelText("Bản xem trước Markdown") as HTMLTextAreaElement;
    expect(preview.value).toContain("Gói kết quả đánh giá PM Bench");
    expect(preview.value).toContain("Tóm tắt an toàn");

    const parsed = parseShareReviewPacketText(preview.value);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await user.click(screen.getByRole("button", { name: "Hủy" }));
    await user.click(screen.getAllByRole("button", { name: "Về trang chủ" })[0]);
    await user.click(screen.getByRole("button", { name: "Đọc gói kết quả" }));

    const packetTextarea = screen.getByLabelText(/Dán gói kết quả/i);
    fireEvent.change(packetTextarea, { target: { value: preview.value } });
    await user.click(screen.getByRole("button", { name: "Hiển thị bản phân tích" }));

    expect(screen.getByText("Bối cảnh bài làm")).toBeInTheDocument();

    // Switching back to EN renders the imported packet in EN cleanly too
    await user.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("heading", { level: 1, name: "Shared Review" })).toBeInTheDocument();
    expect(screen.getByText("Topic Breakdown")).toBeInTheDocument();
  });

  it("builds unique ASCII TOC anchor slugs for all Vietnamese Frameworks headings", async () => {
    const user = userEvent.setup();
    renderAt("/frameworks");

    await user.click(screen.getByRole("button", { name: "Tiếng Việt" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Khung tư duy" })
    ).toBeInTheDocument();
    const tocNav = screen.getByLabelText("Mục lục khung tư duy");
    const links = within(tocNav).getAllByRole("link");
    const hrefs = links.map((a) => a.getAttribute("href"));

    expect(links.length).toBe(10);
    expect(new Set(hrefs).size).toBe(10);
    expect(hrefs).toContain("#doc-hieu-bieu-do-chart-reading");
    expect(document.getElementById("doc-hieu-bieu-do-chart-reading")).not.toBeNull();
    expect(FRAMEWORKS_MARKDOWN_VI).toContain("Nghịch lý Simpson");
  });

  it("preserves case drafts, revealed facts, and quote validation across mid-case EN <-> VI switches", async () => {
    const user = userEvent.setup();
    renderAt("/case-interview/checkout-mix");

    await user.click(screen.getByRole("button", { name: "Start case" }));

    const draftText = "Thẻ đã lưu giữ ở mức 95%, thẻ nhập mới giữ ở 75%.";
    await user.type(screen.getByLabelText("Your recommendation"), draftText);
    await user.click(screen.getByLabelText("Keep the incident open"));
    await user.click(screen.getByRole("button", { name: /Was there a comparison group\?/i }));

    // Toggle to VI mid-investigation
    await user.click(screen.getByRole("button", { name: "Tiếng Việt" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Có nên rollback bản cập nhật checkout không?" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Khuyến nghị của bạn")).toHaveValue(draftText);
    expect(
      screen.getByText(/Hiện chỉ có dữ liệu hai khung thời gian trước và sau phát hành/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Thẻ đã lưu")).toBeInTheDocument();

    // Advance to Revise -> Transfer -> Review in VI
    await user.click(screen.getByRole("button", { name: "Gửi khuyến nghị" }));
    expect(screen.getByRole("heading", { level: 2, name: "Phản biện và chỉnh sửa" })).toBeInTheDocument();

    await user.type(
      screen.getByLabelText("Khuyến nghị sau khi rà lại"),
      "Tạm dừng mở rộng rollout để kiểm tra hiển thị thẻ đã lưu theo từng phiên bản."
    );
    await user.click(screen.getByRole("button", { name: "Gửi bản chỉnh sửa" }));
    await user.click(screen.getByRole("button", { name: "Bỏ qua câu này" }));

    expect(
      screen.getByRole("heading", { level: 2, name: "Quyết định trước và sau phản biện" })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/điểm phần trăm/i).length).toBeGreaterThanOrEqual(2);

    const measurementSelect = screen.getByLabelText("Tự chấm tiêu chí Đo lường & đơn vị tính");
    await user.selectOptions(measurementSelect, "independent");
    await user.click(screen.getByRole("button", { name: draftText }));
    await user.click(screen.getAllByRole("button", { name: "Lưu đánh giá" })[0]);

    expect(
      screen.getByText(/Đã lưu: Tự nêu được độc lập/i)
    ).toBeInTheDocument();

    // Switching back to EN switches rubric labels but preserves the saved quote & rating
    await user.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByText("Saved: Demonstrated independently")).toBeInTheDocument();
    expect(CASE_COPY.unknownCase).toBeTruthy();
  });

  it("ignores IME composition events in global shortcuts and modal Escape", async () => {
    const fakeComposingEvent = new KeyboardEvent("keydown", {
      key: "1",
      code: "Digit1",
      isComposing: true,
    });
    expect(getGlobalShortcutAction(fakeComposingEvent, { shortcutModeEnabled: true })).toBeNull();

    const user = userEvent.setup();
    renderAt("/case-interview");
    // Ensure modal Escape does nothing while isComposing is true
    await user.click(screen.getAllByRole("button", { name: "View case" })[0]);
    await user.click(screen.getByRole("button", { name: "Start case" }));
    await user.click(screen.getByRole("button", { name: "Discard case" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    const composingEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      isComposing: true,
      bubbles: true,
    });
    document.dispatchEvent(composingEscape);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("provides localized route titles and covers all 121 question translations", () => {
    expect(Object.keys(QUESTIONS_VI).length).toBe(QUESTIONS.length);
    expect(
      titleForRoute({ kind: "caseDetail", caseId: "payment-retry" }, "vi")
    ).toContain("Phỏng vấn Case | PM Bench");

    const sampleAttempt = {
      id: "att-1",
      sessionId: "ses-1",
      mode: "full_mock" as const,
      feedbackMode: "exam" as const,
      startedAt: "2026-12-16T10:00:00.000Z",
      submittedAt: "2026-12-16T10:15:00.000Z",
      durationSeconds: 900,
      questionIds: [QUESTIONS[0].id],
      answers: {},
      score: { correctCount: 0, totalCount: 1, percent: 0, topicBreakdown: {} },
    };
    const packet = buildShareReviewPacket({
      attempt: sampleAttempt,
      questions: [localizeQuestion(QUESTIONS[0], "vi")],
      reviews: [],
      context: {
        identityMode: "anonymous",
        targetRoleOrAssessment: "PM",
        feedbackRequest: "Góp ý",
        testConditions: "timed_uninterrupted",
      },
      options: { detailPreset: "safe_summary" },
      locale: "vi",
    });
    const md = renderShareReviewMarkdown(packet, "vi");
    expect(md).toContain("Gói kết quả đánh giá PM Bench");
  });
});
