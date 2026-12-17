import type { KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from "react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import "./cases/cases.css";
import { APP_NAME } from "./branding";
import { getCaseSpec } from "./cases/catalog";
import { CaseLibraryView } from "./cases/CaseLibraryView";
import { CaseWorkspaceView } from "./cases/CaseWorkspaceView";
import { useCaseInterview } from "./cases/useCaseInterview";
import { type CaseId, type CaseRun } from "./cases/types";
import { DiscoveryPulsePanel } from "./DiscoveryPulsePanel";
import { getCaseCopy, getLocalizedCaseSpec } from "./i18n/cases.vi";
import {
  formatLocaleDateTime,
  formatLocaleDuration,
  formatLocaleShortDate,
} from "./i18n/format";
import { getFrameworksMarkdown } from "./i18n/frameworks.vi";
import { LanguageToggle } from "./i18n/LanguageToggle";
import { loadLocale, LocaleContext, saveLocale, useLocale } from "./i18n/LocaleContext";
import { localizeQuestion } from "./i18n/questions.vi";
import type { Locale } from "./i18n/types";
import {
  formatTimingLineShort,
  getAppTagline,
  getConfidenceLabel,
  getConfidenceName,
  getDifficultyLabel,
  getFeedbackModeLabel,
  getFrameworkCue,
  getModeLabel,
  getPriorityReasonLabel,
  getShortcutDefinitionsVi,
  getShortcutGroupLabel,
  getTestConditionOptions,
  getTopicLabel,
  UI_COPY,
} from "./i18n/ui";
import { ModalOverlay, trapFocusInDialog } from "./ModalOverlay";
import {
  addQuestionVisibleSeconds,
  buildTimingSummary,
  markQuestionSeen,
  recordQuestionAnswered,
  type TimingSummary,
} from "./questionTiming";
import { FULL_MOCK_QUESTION_COUNT, QUESTIONS, TOPIC_ORDER } from "./questions";
import {
  buildConfidenceSummary,
  buildQuestionReviews,
  type ConfidenceSummary,
  getWrongReviewsByPriority,
  scoreQuestions,
  selectFullMockQuestions,
  selectTopicQuestions,
} from "./scoring";
import {
  type AppRoute,
  type ParsedRoute,
  parseRoute,
  pathForRoute,
  titleForRoute,
} from "./routes";
import {
  CONFIDENCE_SHORTCUTS,
  getGlobalShortcutAction,
  SHORTCUT_DEFINITIONS,
  type ShortcutDefinition,
} from "./shortcuts";
import {
  buildShareReviewPacket,
  getDefaultShareContext,
  parseShareReviewPacketText,
  renderShareReviewMarkdown,
  type ShareCandidateContext,
  type ShareDetailPreset,
  type ShareReviewPacket,
} from "./shareReport";
import {
  clearActiveSessionSnapshot,
  findAttemptById,
  findHostedShareReceipt,
  loadActiveSessionSnapshot,
  loadAttempts,
  loadKeyboardTipDismissed,
  loadShortcutModeEnabled,
  removeHostedShareReceipt,
  saveActiveSessionSnapshot,
  saveAttempt,
  saveHostedShareReceipt,
  saveKeyboardTipDismissed,
  saveShortcutModeEnabled,
  type HostedShareReceipt,
} from "./storage";
import { trackTelemetry } from "./telemetry";
import type {
  Attempt,
  ChoiceId,
  Confidence,
  FeedbackMode,
  Question,
  QuestionReview,
  SessionMode,
  TestSession,
  Topic,
} from "./types";

type View =
  | "home"
  | "test"
  | "results"
  | "frameworks"
  | "sharedReview"
  | "caseLibrary"
  | "caseDetail";
type ThemeMode = "light" | "dark";
type RouteNotice = NonNullable<ParsedRoute["message"]>;

const QUESTION_BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]));
const THEME_KEY = "pm-assessment-theme-v1";

function getLatestAttemptId() {
  return loadAttempts()[0]?.id;
}

function parseCurrentRoute() {
  if (typeof window === "undefined") return parseRoute("/");
  return parseRoute(window.location.pathname, { latestAttemptId: getLatestAttemptId() });
}

function findRouteAttempt(route: AppRoute) {
  if (route.kind !== "results") return null;
  return findAttemptById(route.attemptId) ?? null;
}

function getSelectionFromRoute(route: AppRoute): {
  mode: SessionMode;
  feedbackMode: FeedbackMode;
  topic: Topic;
} {
  if (route.kind === "assessment") {
    return {
      mode: route.mode,
      feedbackMode: route.feedbackMode,
      topic: route.topic ?? "product_analytics",
    };
  }

  return {
    mode: "full_mock",
    feedbackMode: "exam",
    topic: "product_analytics",
  };
}

function getViewFromRoute(route: AppRoute, resultAttempt: Attempt | null): View {
  if (route.kind === "frameworks") return "frameworks";
  if (route.kind === "sharedReview") return "sharedReview";
  if (route.kind === "caseLibrary") return "caseLibrary";
  if (route.kind === "caseDetail") return "caseDetail";
  if (route.kind === "results" && resultAttempt) return "results";
  return "home";
}

function routeForSelection(
  mode: SessionMode,
  feedbackMode: FeedbackMode,
  topic: Topic
): AppRoute {
  if (mode === "full_mock") {
    return { kind: "assessment", mode, feedbackMode };
  }

  return { kind: "assessment", mode, feedbackMode, topic };
}

function locationForPath(path: string, preserveSearch: boolean) {
  if (typeof window === "undefined") return path;
  return `${path}${preserveSearch ? window.location.search : ""}`;
}

function syncBrowserPath(
  canonicalPath: string,
  action: "pushState" | "replaceState",
  preserveSearch = false
) {
  if (typeof window === "undefined") return;

  const nextLocation = locationForPath(canonicalPath, preserveSearch);
  const currentLocation = `${window.location.pathname}${window.location.search}`;
  if (currentLocation === nextLocation) return;

  window.history[action](window.history.state, "", nextLocation);
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem(THEME_KEY);
  return stored === "dark" ? "dark" : "light";
}

function timerClassName(remainingSeconds: number) {
  if (remainingSeconds <= 60) return "timer timer--critical";
  if (remainingSeconds <= 5 * 60) return "timer timer--warning";
  return "timer";
}

function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatTimer(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function getTimerOverrideSeconds() {
  const value = new URLSearchParams(window.location.search).get("timerSeconds");
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 30) return undefined;
  return Math.floor(parsed);
}

function getQuestionsFromAttempt(attempt: Attempt) {
  return attempt.questionIds
    .map((questionId) => QUESTION_BY_ID.get(questionId))
    .filter((question): question is Question => Boolean(question));
}

function getChoiceText(question: Question, choiceId: ChoiceId | undefined, locale: Locale) {
  if (!choiceId) return UI_COPY[locale].unansweredText;
  return (
    question.choices.find((choice) => choice.id === choiceId)?.text ??
    UI_COPY[locale].unknownChoiceText
  );
}

function isPracticeAnswerLocked(session: TestSession, questionId: string) {
  return session.feedbackMode === "practice" && Boolean(session.answers[questionId]);
}

type RestoredActiveSession = {
  session: TestSession;
  questions: Question[];
  remainingSeconds: number;
  confidenceDrafts: Record<string, Confidence>;
};

function routeMatchesSession(route: AppRoute, session: TestSession) {
  if (route.kind !== "assessment") return false;
  if (route.mode !== session.mode) return false;
  if (route.feedbackMode !== session.feedbackMode) return false;

  if (route.mode === "topic_drill") {
    return route.topic === session.topicFilter;
  }

  return true;
}

function getElapsedSecondsSinceSaved(savedAt: string) {
  const savedTime = new Date(savedAt).getTime();
  if (!Number.isFinite(savedTime)) return 0;
  return Math.max(0, Math.floor((Date.now() - savedTime) / 1000));
}

function getQuestionsForSession(session: TestSession) {
  const questions = session.questionIds
    .map((questionId) => QUESTION_BY_ID.get(questionId))
    .filter((question): question is Question => Boolean(question));

  return questions.length === session.questionIds.length ? questions : null;
}

function getRestoredActiveSession(route: AppRoute): RestoredActiveSession | null {
  if (route.kind !== "assessment") return null;

  const snapshot = loadActiveSessionSnapshot();
  if (!snapshot) return null;
  if (!routeMatchesSession(route, snapshot.session)) return null;

  const questions = getQuestionsForSession(snapshot.session);
  if (!questions) {
    clearActiveSessionSnapshot();
    return null;
  }

  return {
    session: snapshot.session,
    questions,
    remainingSeconds: Math.max(
      0,
      Math.floor(snapshot.remainingSeconds) - getElapsedSecondsSinceSaved(snapshot.savedAt)
    ),
    confidenceDrafts: snapshot.confidenceDrafts,
  };
}

function routeForSession(session: TestSession): AppRoute {
  return routeForSelection(
    session.mode,
    session.feedbackMode,
    session.topicFilter ?? "product_analytics"
  );
}

export default function App() {
  const initialRouteRef = useRef<ParsedRoute | null>(null);
  if (!initialRouteRef.current) {
    initialRouteRef.current = parseCurrentRoute();
  }
  const initialRoute = initialRouteRef.current;
  const initialRouteAttemptRef = useRef<Attempt | null | undefined>(undefined);
  if (initialRouteAttemptRef.current === undefined) {
    initialRouteAttemptRef.current = findRouteAttempt(initialRoute.route);
  }
  const initialRestoredSessionRef = useRef<RestoredActiveSession | null | undefined>(
    undefined
  );
  if (initialRestoredSessionRef.current === undefined) {
    initialRestoredSessionRef.current = getRestoredActiveSession(initialRoute.route);
  }
  const initialRestoredSession = initialRestoredSessionRef.current;
  const initialSelection = getSelectionFromRoute(initialRoute.route);

  const [routeInfo, setRouteInfo] = useState<ParsedRoute>(initialRoute);
  const [view, setView] = useState<View>(() =>
    initialRestoredSession
      ? "test"
      : getViewFromRoute(initialRoute.route, initialRouteAttemptRef.current ?? null)
  );
  const [attempts, setAttempts] = useState<Attempt[]>(() => loadAttempts());
  const [selectedMode, setSelectedMode] = useState<SessionMode>(initialSelection.mode);
  const [selectedFeedbackMode, setSelectedFeedbackMode] = useState<FeedbackMode>(
    initialSelection.feedbackMode
  );
  const [selectedTopic, setSelectedTopic] = useState<Topic>(initialSelection.topic);
  const [session, setSession] = useState<TestSession | null>(
    initialRestoredSession?.session ?? null
  );
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>(
    initialRestoredSession?.questions ?? []
  );
  const [latestAttempt, setLatestAttempt] = useState<Attempt | null>(
    initialRouteAttemptRef.current ?? null
  );
  const [remainingSeconds, setRemainingSeconds] = useState(
    initialRestoredSession?.remainingSeconds ?? 0
  );
  const [confidenceDrafts, setConfidenceDrafts] = useState<Record<string, Confidence>>(
    initialRestoredSession?.confidenceDrafts ?? {}
  );
  const [unansweredWarning, setUnansweredWarning] = useState<number[] | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [locale, setLocale] = useState<Locale>(() => loadLocale());
  const [keyboardTipDismissed, setKeyboardTipDismissed] = useState(() =>
    loadKeyboardTipDismissed()
  );
  const [shortcutModeEnabled, setShortcutModeEnabled] = useState(() =>
    loadShortcutModeEnabled()
  );
  const [isShortcutHelpOpen, setIsShortcutHelpOpen] = useState(false);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const shortcutHelpOpenerRef = useRef<HTMLElement | null>(null);
  const submittedSessionIds = useRef(new Set<string>());
  const caseInterview = useCaseInterview();
  const [dismissedCaseRouteMessage, setDismissedCaseRouteMessage] = useState(false);

  const resetActiveSession = useCallback(() => {
    setSession(null);
    setSelectedQuestions([]);
    setRemainingSeconds(0);
    setConfidenceDrafts({});
    setUnansweredWarning(null);
  }, []);

  const applyParsedRoute = useCallback(
    (
      parsed: ParsedRoute,
      options?: { keepSession?: boolean; preserveCaseReview?: boolean }
    ) => {
      setRouteInfo(parsed);
      setAttempts(loadAttempts());
      setDismissedCaseRouteMessage(false);

      if (!options?.keepSession) {
        resetActiveSession();
      }

      const selection = getSelectionFromRoute(parsed.route);
      setSelectedMode(selection.mode);
      setSelectedFeedbackMode(selection.feedbackMode);
      setSelectedTopic(selection.topic);

      if (parsed.route.kind === "assessment" && !options?.keepSession) {
        const restoredSession = getRestoredActiveSession(parsed.route);
        if (restoredSession) {
          setSession(restoredSession.session);
          setSelectedQuestions(restoredSession.questions);
          setRemainingSeconds(restoredSession.remainingSeconds);
          setConfidenceDrafts(restoredSession.confidenceDrafts);
          setUnansweredWarning(null);
          setLatestAttempt(null);
          setView("test");
          return;
        }
      }

      if (parsed.route.kind === "frameworks") {
        setLatestAttempt(null);
        setView("frameworks");
        return;
      }

      if (parsed.route.kind === "sharedReview") {
        setLatestAttempt(null);
        setView("sharedReview");
        return;
      }

      if (parsed.route.kind === "caseLibrary") {
        setLatestAttempt(null);
        caseInterview.setViewingReviewRunId(null);
        setView("caseLibrary");
        return;
      }

      if (parsed.route.kind === "caseDetail") {
        setLatestAttempt(null);
        if (!options?.preserveCaseReview) {
          caseInterview.setViewingReviewRunId(null);
        }
        setView("caseDetail");
        return;
      }

      if (parsed.route.kind === "results") {
        const routeAttempt = findRouteAttempt(parsed.route);
        setLatestAttempt(routeAttempt);
        setView(routeAttempt ? "results" : "home");
        return;
      }

      setLatestAttempt(null);
      setView("home");
    },
    [caseInterview.setViewingReviewRunId, resetActiveSession]
  );

  const navigateToRoute = useCallback(
    (
      route: AppRoute,
      options?: {
        replace?: boolean;
        keepSession?: boolean;
        preserveSearch?: boolean;
        skipScroll?: boolean;
        preserveCaseReview?: boolean;
      }
    ) => {
      const parsed = parseRoute(pathForRoute(route), { latestAttemptId: getLatestAttemptId() });
      syncBrowserPath(
        parsed.canonicalPath,
        options?.replace ? "replaceState" : "pushState",
        options?.preserveSearch ?? false
      );
      applyParsedRoute(parsed, {
        keepSession: options?.keepSession,
        preserveCaseReview: options?.preserveCaseReview,
      });

      if (!options?.skipScroll) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [applyParsedRoute]
  );

  const navigateToAssessment = useCallback(
    (
      mode: SessionMode,
      feedbackMode: FeedbackMode,
      topic: Topic,
      options?: { keepSession?: boolean; preserveSearch?: boolean; skipScroll?: boolean }
    ) => {
      navigateToRoute(routeForSelection(mode, feedbackMode, topic), options);
    },
    [navigateToRoute]
  );

  useEffect(() => {
    syncBrowserPath(initialRoute.canonicalPath, "replaceState", true);
  }, [initialRoute.canonicalPath]);

  useEffect(() => {
    saveLocale(locale);
  }, [locale]);

  useEffect(() => {
    document.title = titleForRoute(routeInfo.route, locale);
  }, [locale, routeInfo.route]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (view === "sharedReview") {
      if (existing) {
        existing.content = "noindex, nofollow";
        return () => {
          existing.remove();
        };
      }
      const meta = document.createElement("meta");
      meta.name = "robots";
      meta.content = "noindex, nofollow";
      document.head.appendChild(meta);
      return () => {
        meta.remove();
      };
    }
    if (existing) {
      existing.remove();
    }
  }, [view]);

  const localeValue = useMemo(() => ({ locale, setLocale }), [locale]);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseCurrentRoute();
      syncBrowserPath(parsed.canonicalPath, "replaceState", true);
      caseInterview.syncFromStorage();
      applyParsedRoute(parsed);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [applyParsedRoute, caseInterview.syncFromStorage]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const cycleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  useEffect(() => {
    saveShortcutModeEnabled(shortcutModeEnabled);
  }, [shortcutModeEnabled]);

  const dismissKeyboardTip = useCallback(() => {
    setKeyboardTipDismissed(true);
    saveKeyboardTipDismissed(true);
  }, []);

  const openShortcuts = useCallback(() => {
    shortcutHelpOpenerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setIsShortcutHelpOpen(true);
  }, []);

  const closeShortcuts = useCallback(() => {
    setIsShortcutHelpOpen(false);
    window.setTimeout(() => {
      const opener = shortcutHelpOpenerRef.current;
      if (opener?.isConnected) {
        opener.focus();
      }
      shortcutHelpOpenerRef.current = null;
    }, 0);
  }, []);

  const localizedSelectedQuestions = useMemo(
    () => selectedQuestions.map((question) => localizeQuestion(question, locale)),
    [locale, selectedQuestions]
  );

  const currentQuestion = session
    ? localizedSelectedQuestions[session.currentQuestionIndex]
    : undefined;
  const currentAnswer =
    session && currentQuestion ? session.answers[currentQuestion.id] : undefined;
  const answeredCount = session
    ? selectedQuestions.filter((question) => session.answers[question.id]).length
    : 0;
  const topicQuestionCounts = useMemo(
    () =>
      TOPIC_ORDER.reduce(
        (counts, topic) => ({
          ...counts,
          [topic]: QUESTIONS.filter((question) => question.topic === topic).length,
        }),
        {} as Record<Topic, number>
      ),
    []
  );

  const startSession = useCallback(
    (overrides?: {
      mode?: SessionMode;
      feedbackMode?: FeedbackMode;
      topic?: Topic;
    }) => {
      const nextMode = overrides?.mode ?? selectedMode;
      const nextFeedbackMode = overrides?.feedbackMode ?? selectedFeedbackMode;
      const nextTopic = overrides?.topic ?? selectedTopic;
      const recentQuestionIds = new Set(
        attempts.slice(0, 3).flatMap((attempt) => attempt.questionIds)
      );
      const nextQuestions =
        nextMode === "full_mock"
          ? selectFullMockQuestions(QUESTIONS, { recentQuestionIds })
          : selectTopicQuestions(QUESTIONS, nextTopic);

      if (nextQuestions.length === 0) {
        window.alert(UI_COPY[locale].noQuestionsAlert);
        return;
      }

      navigateToAssessment(nextMode, nextFeedbackMode, nextTopic, {
        keepSession: true,
        preserveSearch: true,
        skipScroll: true,
      });

      const defaultTimeLimitSeconds =
        nextMode === "full_mock" ? 30 * 60 : Math.max(nextQuestions.length, 1) * 90;
      const timeLimitSeconds = getTimerOverrideSeconds() ?? defaultTimeLimitSeconds;
      const startedAt = new Date().toISOString();
      const nextSession: TestSession = {
        id: createId("session"),
        mode: nextMode,
        feedbackMode: nextFeedbackMode,
        topicFilter: nextMode === "topic_drill" ? nextTopic : undefined,
        startedAt,
        timeLimitSeconds,
        questionIds: nextQuestions.map((question) => question.id),
        answers: {},
        currentQuestionIndex: 0,
        questionTimings: nextQuestions[0]
          ? markQuestionSeen({}, nextQuestions[0].id, startedAt)
          : {},
      };

      setSelectedMode(nextMode);
      setSelectedFeedbackMode(nextFeedbackMode);
      setSelectedTopic(nextTopic);
      setSelectedQuestions(nextQuestions);
      setSession(nextSession);
      setLatestAttempt(null);
      setConfidenceDrafts({});
      setUnansweredWarning(null);
      setRemainingSeconds(timeLimitSeconds);
      setView("test");
      trackTelemetry({
        eventName: "session_start",
        surface: "mcq",
        locale,
        properties: {
          mode: nextMode,
          feedbackMode: nextFeedbackMode,
          topic: nextMode === "topic_drill" ? nextTopic : undefined,
          questionCount: nextQuestions.length,
        },
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [attempts, locale, navigateToAssessment, selectedFeedbackMode, selectedMode, selectedTopic]
  );

  const submitSession = useCallback(
    (options?: { skipUnansweredWarning?: boolean }) => {
      if (!session) return;
      if (submittedSessionIds.current.has(session.id)) return;

      const unansweredIndexes = selectedQuestions
        .map((question, index) => (session.answers[question.id] ? null : index + 1))
        .filter((index): index is number => index !== null);

      if (!options?.skipUnansweredWarning && unansweredIndexes.length > 0) {
        setUnansweredWarning(unansweredIndexes);
        return;
      }

      submittedSessionIds.current.add(session.id);
      setUnansweredWarning(null);
      clearActiveSessionSnapshot();

      const submittedAt = new Date().toISOString();
      const attempt: Attempt = {
        id: createId("attempt"),
        sessionId: session.id,
        mode: session.mode,
        feedbackMode: session.feedbackMode,
        topicFilter: session.topicFilter,
        startedAt: session.startedAt,
        submittedAt,
        durationSeconds: Math.max(0, session.timeLimitSeconds - remainingSeconds),
        timeLimitSeconds: session.timeLimitSeconds,
        questionIds: session.questionIds,
        answers: session.answers,
        score: scoreQuestions(selectedQuestions, session.answers),
        questionTimings: session.questionTimings,
      };

      const storedAttempts = saveAttempt(attempt);
      setAttempts(storedAttempts);
      setLatestAttempt(attempt);
      setRemainingSeconds(0);
      const answeredCount = Object.keys(attempt.answers).length;
      const confidentWrongCount = selectedQuestions.filter((question) => {
        const answer = attempt.answers[question.id];
        return answer && answer.choiceId !== question.correctChoiceId && answer.confidence === 3;
      }).length;
      trackTelemetry({
        eventName: "session_complete",
        surface: "results",
        locale,
        properties: {
          mode: attempt.mode,
          feedbackMode: attempt.feedbackMode,
          topic: attempt.topicFilter,
          questionCount: attempt.score.totalCount,
          answeredCount,
          correctPercent: attempt.score.percent,
          confidentWrongCount,
          durationSeconds: attempt.durationSeconds,
        },
      });
      navigateToRoute({ kind: "results", attemptId: attempt.id }, { skipScroll: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [navigateToRoute, remainingSeconds, selectedQuestions, session]
  );

  const selectChoice = useCallback(
    (choiceId: ChoiceId) => {
      setSession((previous) => {
        if (!previous) return previous;
        const questionId = previous.questionIds[previous.currentQuestionIndex];
        const previousAnswer = previous.answers[questionId];
        if (isPracticeAnswerLocked(previous, questionId)) return previous;
        if (previousAnswer?.choiceId === choiceId) return previous;
        const now = new Date().toISOString();
        const questionTimings = recordQuestionAnswered(previous.questionTimings ?? {}, questionId, {
          at: now,
          changedChoice: Boolean(previousAnswer && previousAnswer.choiceId !== choiceId),
        });

        return {
          ...previous,
          questionTimings,
          answers: {
            ...previous.answers,
            [questionId]: {
              choiceId,
              confidence: previousAnswer?.confidence ?? confidenceDrafts[questionId] ?? 2,
            },
          },
        };
      });
    },
    [confidenceDrafts]
  );

  const setCurrentConfidence = useCallback(
    (confidence: Confidence) => {
      if (!session) return;
      const activeQuestionId = session.questionIds[session.currentQuestionIndex];
      if (isPracticeAnswerLocked(session, activeQuestionId)) return;

      setConfidenceDrafts((drafts) => ({ ...drafts, [activeQuestionId]: confidence }));

      setSession((previous) => {
        if (!previous) return previous;
        const questionId = previous.questionIds[previous.currentQuestionIndex];
        const previousAnswer = previous.answers[questionId];
        if (!previousAnswer) return previous;
        if (isPracticeAnswerLocked(previous, questionId)) return previous;
        if (previousAnswer.confidence === confidence) return previous;

        return {
          ...previous,
          questionTimings: recordQuestionAnswered(previous.questionTimings ?? {}, questionId, {
            at: new Date().toISOString(),
            changedChoice: false,
          }),
          answers: {
            ...previous.answers,
            [questionId]: {
              ...previousAnswer,
              confidence,
            },
          },
        };
      });
    },
    [session]
  );

  const moveQuestion = useCallback((direction: -1 | 1) => {
    setSession((previous) => {
      if (!previous) return previous;
      const nextIndex = previous.currentQuestionIndex + direction;
      if (nextIndex < 0 || nextIndex >= previous.questionIds.length) return previous;
      const nextQuestionId = previous.questionIds[nextIndex];
      return {
        ...previous,
        currentQuestionIndex: nextIndex,
        questionTimings: markQuestionSeen(
          previous.questionTimings ?? {},
          nextQuestionId,
          new Date().toISOString()
        ),
      };
    });
  }, []);

  const jumpToQuestion = useCallback((index: number) => {
    setSession((previous) => {
      if (!previous) return previous;
      if (index < 0 || index >= previous.questionIds.length) return previous;
      const nextQuestionId = previous.questionIds[index];
      return {
        ...previous,
        currentQuestionIndex: index,
        questionTimings: markQuestionSeen(
          previous.questionTimings ?? {},
          nextQuestionId,
          new Date().toISOString()
        ),
      };
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const jumpToNextUnanswered = useCallback(() => {
    if (!session) return;
    const total = session.questionIds.length;
    for (let offset = 1; offset <= total; offset += 1) {
      const index = (session.currentQuestionIndex + offset) % total;
      const questionId = session.questionIds[index];
      if (!session.answers[questionId]) {
        jumpToQuestion(index);
        return;
      }
    }
  }, [jumpToQuestion, session]);

  useEffect(() => {
    if (view !== "test" || !session) return;

    const interval = window.setInterval(() => {
      setRemainingSeconds((seconds) => Math.max(seconds - 1, 0));
      setSession((previous) => {
        if (!previous) return previous;
        const questionId = previous.questionIds[previous.currentQuestionIndex];
        return {
          ...previous,
          questionTimings: addQuestionVisibleSeconds(
            previous.questionTimings ?? {},
            questionId,
            1,
            new Date().toISOString()
          ),
        };
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [session?.id, view]);

  useEffect(() => {
    if (view !== "test" || !session) return;

    saveActiveSessionSnapshot({
      version: 1,
      routePath: pathForRoute(routeForSession(session)),
      savedAt: new Date().toISOString(),
      remainingSeconds,
      confidenceDrafts,
      session,
    });
  }, [confidenceDrafts, remainingSeconds, session, view]);

  useEffect(() => {
    if (view === "test" && session && remainingSeconds === 0) {
      submitSession({ skipUnansweredWarning: true });
    }
  }, [remainingSeconds, session, submitSession, view]);

  useEffect(() => {
    if (view !== "test" || !session) return;
    questionHeadingRef.current?.focus({ preventScroll: true });
  }, [session?.currentQuestionIndex, view]);

  useEffect(() => {
    if (view !== "test" || !session) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const action = getGlobalShortcutAction(event, { shortcutModeEnabled });
      if (!action) return;

      if (action.type === "confidence") {
        const questionId = session.questionIds[session.currentQuestionIndex];
        if (isPracticeAnswerLocked(session, questionId)) return;
      }

      if (action.type !== "openHelp") {
        event.preventDefault();
      }

      if (action.type === "answer") {
        selectChoice(action.choiceId);
      } else if (action.type === "confidence") {
        setCurrentConfidence(action.confidence);
      } else if (action.type === "previousQuestion") {
        moveQuestion(-1);
      } else if (action.type === "nextQuestion") {
        moveQuestion(1);
      } else if (action.type === "nextUnanswered") {
        jumpToNextUnanswered();
      } else if (action.type === "openHelp") {
        openShortcuts();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    jumpToNextUnanswered,
    moveQuestion,
    openShortcuts,
    selectChoice,
    session,
    setCurrentConfidence,
    shortcutModeEnabled,
    view,
  ]);

  const resultData = useMemo(() => {
    if (!latestAttempt) {
      return {
        questions: [] as Question[],
        allReviews: [] as QuestionReview[],
        wrongReviews: [] as QuestionReview[],
        confidenceSummary: buildConfidenceSummary([]),
        correctCount: 0,
        timingSummary: undefined as TimingSummary | undefined,
      };
    }

    const questions = getQuestionsFromAttempt(latestAttempt).map((question) =>
      localizeQuestion(question, locale)
    );
    const allReviews = buildQuestionReviews(questions, latestAttempt.answers);
    return {
      questions,
      allReviews,
      wrongReviews: getWrongReviewsByPriority(allReviews),
      confidenceSummary: buildConfidenceSummary(allReviews),
      correctCount: allReviews.filter((review) => review.isCorrect).length,
      timingSummary: buildTimingSummary({
        questions,
        reviews: allReviews,
        questionTimings: latestAttempt.questionTimings,
        durationSeconds: latestAttempt.durationSeconds,
        timeLimitSeconds:
          latestAttempt.timeLimitSeconds ??
          (latestAttempt.mode === "full_mock"
            ? 30 * 60
            : latestAttempt.questionIds.length * 90),
        locale,
      }),
    };
  }, [latestAttempt, locale]);

  const routeNotice: RouteNotice | undefined =
    view === "home" && routeInfo.route.kind === "results" && !latestAttempt
      ? "missing_result"
      : routeInfo.message;
  const headerControls = (
    <>
      <LanguageToggle />
      <ThemeToggle theme={theme} locale={locale} onCycle={cycleTheme} />
    </>
  );

  const activeCaseMeta = caseInterview.storageState.envelope.activeRun
    ? {
        caseId: caseInterview.storageState.envelope.activeRun.caseId,
        title: getLocalizedCaseSpec(caseInterview.storageState.envelope.activeRun.caseId, locale).title,
        stage: caseInterview.storageState.envelope.activeRun.stage,
      }
    : null;
  const activeDetailSpec =
    routeInfo.route.kind === "caseDetail"
      ? getCaseSpec(routeInfo.route.caseId)
      : undefined;

  return (
    <LocaleContext.Provider value={localeValue}>
      <a className="skip-link" href="#main-content">
        {UI_COPY[locale].skipLink}
      </a>
      <main id="main-content" className="app-shell">
        {view === "home" && routeNotice && (
          <RouteNotice notice={routeNotice} onHome={() => navigateToRoute({ kind: "home" })} />
        )}

        {view === "home" && (
          <HomeView
            attempts={attempts}
            selectedMode={selectedMode}
            selectedFeedbackMode={selectedFeedbackMode}
            selectedTopic={selectedTopic}
            questionBankTotal={QUESTIONS.length}
            topicQuestionCounts={topicQuestionCounts}
            activeCaseRun={activeCaseMeta}
            themeToggle={headerControls}
            onModeChange={(mode) =>
              navigateToAssessment(mode, selectedFeedbackMode, selectedTopic)
            }
            onFeedbackModeChange={(feedbackMode) =>
              navigateToAssessment(selectedMode, feedbackMode, selectedTopic)
            }
            onTopicChange={(topic) =>
              navigateToAssessment(selectedMode, selectedFeedbackMode, topic)
            }
            onStart={() => startSession()}
            onBaselineMock={() => startSession({ mode: "full_mock", feedbackMode: "exam" })}
            onWeakTopicDrill={(topic) =>
              startSession({ mode: "topic_drill", feedbackMode: "practice", topic })
            }
            onCaseInterview={() => navigateToRoute({ kind: "caseLibrary" })}
            onFrameworks={() => navigateToRoute({ kind: "frameworks" })}
            onSharedReview={() => navigateToRoute({ kind: "sharedReview" })}
          />
        )}

        {view === "caseLibrary" && (
          <CaseLibraryView
            storageState={caseInterview.storageState}
            routeMessage={
              !dismissedCaseRouteMessage && routeInfo.message === "unknown_case"
                ? "unknown_case"
                : undefined
            }
            themeToggle={headerControls}
            onBackHome={() => navigateToRoute({ kind: "home" })}
            onDismissRouteMessage={() => setDismissedCaseRouteMessage(true)}
            onOpenCase={(caseId) =>
              navigateToRoute({ kind: "caseDetail", caseId })
            }
            onOpenReview={(caseId, runId) => {
              caseInterview.setViewingReviewRunId(runId);
              navigateToRoute(
                { kind: "caseDetail", caseId },
                { preserveCaseReview: true }
              );
            }}
            onClearCaseData={caseInterview.clearAllCases}
          />
        )}

        {view === "caseDetail" && activeDetailSpec && (
          <CaseWorkspaceView
            spec={activeDetailSpec}
            storageState={caseInterview.storageState}
            viewingReviewRunId={caseInterview.viewingReviewRunId}
            themeToggle={headerControls}
            onBackToLibrary={() => navigateToRoute({ kind: "caseLibrary" })}
            onOpenCase={(caseId) =>
              navigateToRoute({ kind: "caseDetail", caseId })
            }
            onOpenReview={(runId) => caseInterview.setViewingReviewRunId(runId)}
            onCloseReview={() => caseInterview.setViewingReviewRunId(null)}
            onStartCase={caseInterview.startCase}
            onDiscardIncompatible={caseInterview.discardIncompatible}
            onDiscardActiveCase={caseInterview.discardActiveCase}
            onSelectStance={caseInterview.selectStance}
            onUpdateDraft={caseInterview.updateDraft}
            onRevealFact={caseInterview.revealFact}
            onRevealHint={caseInterview.revealHint}
            onSubmitInitial={caseInterview.submitInitial}
            onSubmitRevision={caseInterview.submitRevision}
            onSubmitTransfer={caseInterview.submitTransfer}
            onSaveCriterionRating={(runId, params) =>
              caseInterview.saveCriterionRating(activeDetailSpec.id, runId, params)
            }
            onUpdateTransferReview={(runId, transferReview) =>
              caseInterview.updateTransferReview(
                activeDetailSpec.id,
                runId,
                transferReview
              )
            }
          />
        )}

      {view === "test" && session && currentQuestion && (
        <TestView
          answer={currentAnswer}
          answeredCount={answeredCount}
          currentConfidence={
            currentAnswer?.confidence ?? confidenceDrafts[currentQuestion.id] ?? 2
          }
          currentIndex={session.currentQuestionIndex}
          isAnswerLocked={
            currentQuestion ? isPracticeAnswerLocked(session, currentQuestion.id) : false
          }
          keyboardTipDismissed={keyboardTipDismissed}
          question={currentQuestion}
          questions={localizedSelectedQuestions}
          questionCount={localizedSelectedQuestions.length}
          remainingSeconds={remainingSeconds}
          session={session}
          shortcutModeEnabled={shortcutModeEnabled}
          unansweredWarning={unansweredWarning}
          onAnswer={selectChoice}
          onConfidence={setCurrentConfidence}
          onDismissKeyboardTip={dismissKeyboardTip}
          onDismissSubmitWarning={() => setUnansweredWarning(null)}
          onJump={jumpToQuestion}
          onJumpNextUnanswered={jumpToNextUnanswered}
          onMove={moveQuestion}
          onOpenShortcuts={openShortcuts}
          questionHeadingRef={questionHeadingRef}
          onSubmit={() => submitSession()}
          onSubmitAnyway={() => submitSession({ skipUnansweredWarning: true })}
        />
      )}

      {view === "results" && latestAttempt && (
        <ResultsView
          attempt={latestAttempt}
          allReviews={resultData.allReviews}
          confidenceSummary={resultData.confidenceSummary}
          correctCount={resultData.correctCount}
          questions={resultData.questions}
          timingSummary={resultData.timingSummary}
          wrongReviews={resultData.wrongReviews}
          themeToggle={headerControls}
          onFullMock={() => startSession({ mode: "full_mock", feedbackMode: "exam" })}
          onDrillWeakest={(topic) => {
            trackTelemetry({
              eventName: "weakest_drill_click",
              surface: "results",
              locale,
              properties: { topic },
            });
            startSession({ mode: "topic_drill", feedbackMode: "practice", topic });
          }}
          onFrameworks={() => navigateToRoute({ kind: "frameworks" })}
          onHome={() => navigateToRoute({ kind: "home" })}
        />
      )}

      {view === "frameworks" && (
        <FrameworksView
          themeToggle={headerControls}
          onBack={() => navigateToRoute({ kind: "home" })}
        />
      )}

      {view === "sharedReview" && (
        <SharedReviewView
          shareId={
            routeInfo.route.kind === "sharedReview" ? routeInfo.route.shareId : undefined
          }
          themeToggle={headerControls}
          onBack={() => navigateToRoute({ kind: "home" })}
        />
      )}

      {isShortcutHelpOpen && (
        <ShortcutsHelpOverlay
          shortcutModeEnabled={shortcutModeEnabled}
          onShortcutModeChange={setShortcutModeEnabled}
          onClose={closeShortcuts}
        />
      )}
    </main>
    </LocaleContext.Provider>
  );
}

function RouteNotice({ notice, onHome }: { notice: RouteNotice; onHome: () => void }) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const isMissingResult = notice === "missing_result";
  const message = isMissingResult ? ui.missingResultBody : ui.unknownLinkBody;

  return (
    <section className="panel route-notice" role="status" aria-live="polite">
      <div>
        <strong>{isMissingResult ? ui.missingResultTitle : ui.unknownLinkTitle}</strong>
        <p>{message}</p>
      </div>
      <button className="secondary-button compact-button" type="button" onClick={onHome}>
        {isMissingResult ? ui.missingResultCta : ui.unknownLinkCta}
      </button>
    </section>
  );
}

function ShortcutsHelpOverlay({
  shortcutModeEnabled,
  onShortcutModeChange,
  onClose,
}: {
  shortcutModeEnabled: boolean;
  onShortcutModeChange: (enabled: boolean) => void;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const groups = useMemo(() => {
    const definitions: readonly ShortcutDefinition[] =
      locale === "vi" ? getShortcutDefinitionsVi() : SHORTCUT_DEFINITIONS;
    return definitions.reduce(
      (result, shortcut) => {
        const existing = result.find((group) => group.name === shortcut.group);
        if (existing) {
          existing.shortcuts.push(shortcut);
        } else {
          result.push({ name: shortcut.group, shortcuts: [shortcut] });
        }
        return result;
      },
      [] as Array<{
        name: ShortcutDefinition["group"];
        shortcuts: ShortcutDefinition[];
      }>
    );
  }, [locale]);

  useEffect(() => {
    closeButtonRef.current?.focus({ preventScroll: true });
  }, []);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    trapFocusInDialog(event, dialogRef.current);
  };

  return (
    <ModalOverlay
      className="shortcut-dialog"
      dialogRef={dialogRef}
      labelledBy="shortcut-dialog-title"
      onClose={onClose}
      onKeyDown={handleKeyDown}
    >
      <div className="shortcut-dialog-header">
        <div>
          <h2 id="shortcut-dialog-title">{ui.shortcutsTitle}</h2>
          <p>{ui.shortcutsSubtitle}</p>
        </div>
      </div>

      <div className="shortcut-setting">
        <span className="control-label">{ui.shortcutsControlLabel}</span>
        <div className="segmented-control" aria-label={ui.shortcutsControlLabel}>
          <button
            type="button"
            className={shortcutModeEnabled ? "active" : ""}
            aria-pressed={shortcutModeEnabled}
            onClick={() => onShortcutModeChange(true)}
          >
            {ui.on}
          </button>
          <button
            type="button"
            className={!shortcutModeEnabled ? "active" : ""}
            aria-pressed={!shortcutModeEnabled}
            onClick={() => onShortcutModeChange(false)}
          >
            {ui.off}
          </button>
        </div>
      </div>

      <div className="shortcut-groups">
        {groups.map((group) => (
          <section className="shortcut-group" key={group.name}>
            <h3>{getShortcutGroupLabel(group.name, locale)}</h3>
            <dl>
              {group.shortcuts.map((shortcut) => (
                <div key={shortcut.id}>
                  <dt>
                    <kbd>{shortcut.keys}</kbd>
                    <span>{shortcut.label}</span>
                  </dt>
                  <dd>{shortcut.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <div className="shortcut-dialog-actions">
        <button
          className="utility-button compact-button"
          type="button"
          ref={closeButtonRef}
          onClick={onClose}
        >
          {ui.close}
        </button>
      </div>
    </ModalOverlay>
  );
}

function ThemeToggle({
  theme,
  locale,
  onCycle,
}: {
  theme: ThemeMode;
  locale: Locale;
  onCycle: () => void;
}) {
  const ui = UI_COPY[locale];
  const label = theme === "light" ? ui.themeLight : ui.themeDark;
  const next = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      className="utility-button"
      onClick={onCycle}
      aria-label={ui.themeAria(label, next)}
      title={ui.themeTitle(label, next)}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {theme === "light" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </>
        ) : (
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        )}
      </svg>
      <span>{ui.themeLabel(theme === "light")}</span>
    </button>
  );
}

function BrandStamp() {
  return (
    <div className="brand-stamp" aria-hidden="true">
      <span className="brand-stamp-top">PM /</span>
      <span className="brand-stamp-bottom">Bench</span>
    </div>
  );
}

type HomeViewProps = {
  attempts: Attempt[];
  selectedMode: SessionMode;
  selectedFeedbackMode: FeedbackMode;
  selectedTopic: Topic;
  questionBankTotal: number;
  topicQuestionCounts: Record<Topic, number>;
  activeCaseRun?: { caseId: CaseId; title: string; stage: CaseRun["stage"] } | null;
  themeToggle: ReactNode;
  onModeChange: (mode: SessionMode) => void;
  onFeedbackModeChange: (mode: FeedbackMode) => void;
  onTopicChange: (topic: Topic) => void;
  onStart: () => void;
  onBaselineMock: () => void;
  onWeakTopicDrill: (topic: Topic) => void;
  onCaseInterview: () => void;
  onFrameworks: () => void;
  onSharedReview: () => void;
};

function HomeView({
  attempts,
  selectedMode,
  selectedFeedbackMode,
  selectedTopic,
  questionBankTotal,
  topicQuestionCounts,
  activeCaseRun,
  themeToggle,
  onModeChange,
  onFeedbackModeChange,
  onTopicChange,
  onStart,
  onBaselineMock,
  onWeakTopicDrill,
  onCaseInterview,
  onFrameworks,
  onSharedReview,
}: HomeViewProps) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const caseCopy = getCaseCopy(locale);
  const latestAttempt = attempts[0];
  const latestWeakTopic = latestAttempt?.score.weakestTopic;
  const selectedSessionCopy =
    selectedMode === "full_mock"
      ? ui.fullMockSummaryCopy(FULL_MOCK_QUESTION_COUNT)
      : ui.topicDrillSummaryCopy(getTopicLabel(selectedTopic, locale));
  const feedbackCopy =
    selectedFeedbackMode === "exam" ? ui.examFeedbackCopy : ui.practiceFeedbackCopy;

  return (
    <div className="stack">
      <header className="top-header">
        <div className="brand-lockup">
          <BrandStamp />
          <div>
            <h1>{APP_NAME}</h1>
            <p>{getAppTagline(locale)}</p>
          </div>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button className="secondary-button" type="button" onClick={onSharedReview}>
            {ui.headerReviewPacket}
          </button>
          <button className="secondary-button" type="button" onClick={onFrameworks}>
            {ui.headerFrameworks}
          </button>
        </div>
      </header>

      <section className="panel start-panel">
        <div className="quick-launch" aria-label={ui.quickLaunchAria}>
          <button className="quick-launch-card primary" type="button" onClick={onBaselineMock}>
            <span>{ui.quickBaselineEyebrow}</span>
            <strong>{ui.quickBaselineTitle}</strong>
          </button>
          <button
            className="quick-launch-card"
            type="button"
            disabled={!latestWeakTopic}
            onClick={() => latestWeakTopic && onWeakTopicDrill(latestWeakTopic)}
          >
            <span>{ui.quickRepairEyebrow}</span>
            <strong>
              {latestWeakTopic ? getTopicLabel(latestWeakTopic, locale) : ui.quickRepairEmpty}
            </strong>
          </button>
          <button className="quick-launch-card" type="button" onClick={onFrameworks}>
            <span>{ui.quickFrameworksEyebrow}</span>
            <strong>{ui.quickFrameworksTitle}</strong>
          </button>
        </div>

        <div className="start-panel-grid">
          <div className="start-controls">
            <div className="control-grid">
              <div className="control-block">
                <span className="control-label">{ui.modeLabel}</span>
                <div className="segmented-control" aria-label={ui.modeLabel}>
                  <button
                    type="button"
                    className={selectedMode === "full_mock" ? "active" : ""}
                    aria-pressed={selectedMode === "full_mock"}
                    onClick={() => onModeChange("full_mock")}
                  >
                    {getModeLabel("full_mock", locale)}
                  </button>
                  <button
                    type="button"
                    className={selectedMode === "topic_drill" ? "active" : ""}
                    aria-pressed={selectedMode === "topic_drill"}
                    onClick={() => onModeChange("topic_drill")}
                  >
                    {getModeLabel("topic_drill", locale)}
                  </button>
                </div>
              </div>

              <div className="control-block">
                <span className="control-label">{ui.feedbackLabel}</span>
                <div className="segmented-control" aria-label={ui.feedbackLabel}>
                  <button
                    type="button"
                    className={selectedFeedbackMode === "exam" ? "active" : ""}
                    aria-pressed={selectedFeedbackMode === "exam"}
                    onClick={() => onFeedbackModeChange("exam")}
                  >
                    {getFeedbackModeLabel("exam", locale)}
                  </button>
                  <button
                    type="button"
                    className={selectedFeedbackMode === "practice" ? "active" : ""}
                    aria-pressed={selectedFeedbackMode === "practice"}
                    onClick={() => onFeedbackModeChange("practice")}
                  >
                    {getFeedbackModeLabel("practice", locale)}
                  </button>
                </div>
              </div>

              {selectedMode === "topic_drill" && (
                <label className="control-block">
                  <span className="control-label">{ui.topicLabel}</span>
                  <select
                    value={selectedTopic}
                    onChange={(event) => onTopicChange(event.target.value as Topic)}
                  >
                    {TOPIC_ORDER.map((topic) => (
                      <option key={topic} value={topic}>
                        {getTopicLabel(topic, locale)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="session-summary" aria-label={ui.selectedSummaryAria}>
              <div>
                <strong>{getModeLabel(selectedMode, locale)}</strong>
                <span>{selectedSessionCopy}</span>
              </div>
              <div>
                <strong>{getFeedbackModeLabel(selectedFeedbackMode, locale)}</strong>
                <span>{feedbackCopy}</span>
              </div>
            </div>

            {selectedMode === "full_mock" && (
              <div className="mock-rationale" aria-label={ui.why21Aria}>
                <strong>{ui.why21Title}</strong>
                <span>{ui.why21Body}</span>
              </div>
            )}

            <button className="primary-button start-button" type="button" onClick={onStart}>
              {selectedMode === "full_mock" ? ui.startFullMock : ui.startTopicDrill}
            </button>
          </div>

          <aside className="next-action" aria-label={ui.nextBestActionAria}>
            <span className="control-label">{ui.nextBestActionLabel}</span>
            {latestWeakTopic ? (
              <>
                <h2>
                  {ui.repairPrefix} {getTopicLabel(latestWeakTopic, locale)}
                </h2>
                <p>
                  {ui.latestScoreCopy(
                    getModeLabel(latestAttempt.mode, locale),
                    latestAttempt.score.percent
                  )}
                </p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => onWeakTopicDrill(latestWeakTopic)}
                >
                  {ui.startPracticeDrill}
                </button>
              </>
            ) : attempts.length > 0 ? (
              <>
                <h2>{ui.validatePressureTitle}</h2>
                <p>{ui.validatePressureBody}</p>
                <button className="primary-button" type="button" onClick={onBaselineMock}>
                  {ui.startExamMock}
                </button>
              </>
            ) : (
              <>
                <h2>{ui.setBaselineTitle}</h2>
                <p>{ui.setBaselineBody}</p>
                <button className="primary-button" type="button" onClick={onBaselineMock}>
                  {ui.startBaselineMock}
                </button>
              </>
            )}
            <button className="secondary-button" type="button" onClick={onFrameworks}>
              {ui.refreshFrameworks}
            </button>
          </aside>
        </div>

        <div className="bank-strip" aria-label={ui.bankStripAria}>
          <div>
            <strong>{questionBankTotal}</strong>
            <span>{ui.originalQuestionsLabel}</span>
          </div>
          <div>
            <strong>{Math.min(...Object.values(topicQuestionCounts))}</strong>
            <span>{ui.perTopicLabel}</span>
          </div>
          <div>
            <strong>{selectedMode === "full_mock" ? FULL_MOCK_QUESTION_COUNT : "10"}</strong>
            <span>{selectedMode === "full_mock" ? ui.mockLengthLabel : ui.drillCapLabel}</span>
          </div>
        </div>
      </section>

      <section className="panel case-home-entry" aria-labelledby="case-home-heading">
        <div className="case-home-copy">
          <h2 id="case-home-heading">{ui.caseHomeHeading}</h2>
          <p>{caseCopy.librarySummary}</p>
          {activeCaseRun && (
            <p className="case-home-active">{ui.caseHomeActive(activeCaseRun.title)}</p>
          )}
        </div>
        <button type="button" className="secondary-button" onClick={onCaseInterview}>
          {activeCaseRun ? ui.resumeCaseInterview : ui.caseHomeHeading}
        </button>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.latestAttemptsHeading}</h2>
          <span>
            {attempts.length ? ui.latestAttemptsRecent(attempts.length) : ui.noHistoryYet}
          </span>
        </div>

        {attempts.length === 0 ? (
          <p className="empty-state">
            <strong>{ui.latestAttemptsEmptyHeading}</strong>
            {ui.latestAttemptsEmptyBody}
          </p>
        ) : (
          <div className="attempt-list">
            {attempts.slice(0, 3).map((attempt) => (
              <div className="attempt-row" key={attempt.id}>
                <div>
                  <strong>{formatLocaleShortDate(attempt.submittedAt, locale)}</strong>
                  <span>
                    {getModeLabel(attempt.mode, locale)}
                    {attempt.topicFilter ? `: ${getTopicLabel(attempt.topicFilter, locale)}` : ""} ·{" "}
                    {getFeedbackModeLabel(attempt.feedbackMode, locale)}
                  </span>
                </div>
                <div>
                  <strong>
                    {attempt.score.correctCount}/{attempt.score.totalCount}
                  </strong>
                  <span>{attempt.score.percent}%</span>
                </div>
                <div>
                  <strong>{ui.weakestCol}</strong>
                  <span>
                    {attempt.score.weakestTopic
                      ? getTopicLabel(attempt.score.weakestTopic, locale)
                      : ui.noneText}
                  </span>
                </div>
                <div className="attempt-action">
                  {attempt.score.weakestTopic ? (
                    <button
                      className="secondary-button compact-button"
                      type="button"
                      onClick={() => onWeakTopicDrill(attempt.score.weakestTopic!)}
                    >
                      {ui.drillButton}
                    </button>
                  ) : (
                    <button
                      className="secondary-button compact-button"
                      type="button"
                      onClick={onBaselineMock}
                    >
                      {ui.mockButton}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel coverage-panel">
        <div className="section-heading">
          <h2>{ui.coverageHeading}</h2>
          <span>{ui.coverageSubheading}</span>
        </div>
        <div className="coverage-grid">
          {TOPIC_ORDER.map((topic) => (
            <div className="coverage-chip" key={topic}>
              <strong>{topicQuestionCounts[topic]}</strong>
              <span>{getTopicLabel(topic, locale)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel scoring-guide">
        <div className="section-heading">
          <h2>{ui.howScoringWorksHeading}</h2>
          <span>{ui.howScoringWorksSubheading}</span>
        </div>
        <div className="scoring-guide-grid">
          <div>
            <strong>{ui.scoreGuideTitle}</strong>
            <p>{ui.scoreGuideBody}</p>
          </div>
          <div>
            <strong>{ui.confidenceGuideTitle}</strong>
            <p>{ui.confidenceGuideBody}</p>
          </div>
          <div>
            <strong>{ui.weaknessGuideTitle}</strong>
            <p>{ui.weaknessGuideBody}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

type TestViewProps = {
  answer: { choiceId: ChoiceId; confidence: Confidence } | undefined;
  answeredCount: number;
  currentConfidence: Confidence;
  currentIndex: number;
  isAnswerLocked: boolean;
  keyboardTipDismissed: boolean;
  question: Question;
  questions: Question[];
  questionCount: number;
  remainingSeconds: number;
  session: TestSession;
  shortcutModeEnabled: boolean;
  unansweredWarning: number[] | null;
  onAnswer: (choiceId: ChoiceId) => void;
  onConfidence: (confidence: Confidence) => void;
  onDismissKeyboardTip: () => void;
  onDismissSubmitWarning: () => void;
  onJump: (index: number) => void;
  onJumpNextUnanswered: () => void;
  onMove: (direction: -1 | 1) => void;
  onOpenShortcuts: () => void;
  questionHeadingRef: RefObject<HTMLHeadingElement | null>;
  onSubmit: () => void;
  onSubmitAnyway: () => void;
};

function TestView({
  answer,
  answeredCount,
  currentConfidence,
  currentIndex,
  isAnswerLocked,
  keyboardTipDismissed,
  question,
  questions,
  questionCount,
  remainingSeconds,
  session,
  shortcutModeEnabled,
  unansweredWarning,
  onAnswer,
  onConfidence,
  onDismissKeyboardTip,
  onDismissSubmitWarning,
  onJump,
  onJumpNextUnanswered,
  onMove,
  onOpenShortcuts,
  questionHeadingRef,
  onSubmit,
  onSubmitAnyway,
}: TestViewProps) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const answerButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const confidenceButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const submitWarningRef = useRef<HTMLElement | null>(null);
  const isPracticeFeedbackVisible = session.feedbackMode === "practice" && Boolean(answer);
  const isCorrect = answer?.choiceId === question.correctChoiceId;
  const progressPercent = questionCount > 0 ? Math.round((answeredCount / questionCount) * 100) : 0;
  const hasUnanswered = answeredCount < questionCount;

  useEffect(() => {
    if (!unansweredWarning) return;
    const warningEl = submitWarningRef.current;
    if (!warningEl) return;
    const stickyBar = warningEl.closest(".test-layout")?.querySelector(".test-bar");
    const stickyOffset = stickyBar ? Math.ceil(stickyBar.getBoundingClientRect().height) + 16 : 0;
    if (stickyOffset > 0 && "style" in warningEl) {
      warningEl.style.scrollMarginTop = `${stickyOffset}px`;
    }
    warningEl.scrollIntoView?.({
      block: "nearest",
      behavior: "auto",
    });
    warningEl.focus?.({ preventScroll: true });
  }, [unansweredWarning]);

  const focusAdjacentButton = (
    event: ReactKeyboardEvent<HTMLDivElement>,
    refs: Array<HTMLButtonElement | null>,
    direction: -1 | 1
  ) => {
    const availableButtons = refs.filter(
      (button): button is HTMLButtonElement => button !== null && !button.disabled
    );
    if (availableButtons.length === 0) return;

    event.preventDefault();
    event.stopPropagation();

    const currentIndex = availableButtons.findIndex((button) => button === document.activeElement);
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : availableButtons.length - 1
        : Math.min(Math.max(currentIndex + direction, 0), availableButtons.length - 1);

    availableButtons[nextIndex]?.focus();
  };

  const handleAnswerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown") {
      focusAdjacentButton(event, answerButtonRefs.current, 1);
    } else if (event.key === "ArrowUp") {
      focusAdjacentButton(event, answerButtonRefs.current, -1);
    }
  };

  const handleConfidenceKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      focusAdjacentButton(event, confidenceButtonRefs.current, 1);
    } else if (event.key === "ArrowLeft") {
      focusAdjacentButton(event, confidenceButtonRefs.current, -1);
    }
  };

  return (
    <div className="test-layout">
      <header className="test-bar">
        <div>
          <strong>
            {getModeLabel(session.mode, locale)} ·{" "}
            {getFeedbackModeLabel(session.feedbackMode, locale)}
          </strong>
          <span>{ui.answeredProgress(answeredCount, questionCount, progressPercent)}</span>
          <div className="progress-bar" aria-hidden="true">
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
        <div
          className={timerClassName(remainingSeconds)}
          role="timer"
          aria-live="off"
          aria-label={ui.timeRemainingAria(formatTimer(remainingSeconds))}
        >
          {formatTimer(remainingSeconds)}
        </div>
        <div className="test-bar-actions">
          <LanguageToggle />
          <button className="primary-button" type="button" onClick={onSubmit}>
            {ui.submit}
          </button>
        </div>
      </header>

      <nav
        className="question-navigator"
        role="tablist"
        aria-label={ui.jumpToQuestionAria}
      >
        {questions.map((q, index) => {
          const isAnswered = Boolean(session.answers[q.id]);
          const isCurrent = index === currentIndex;
          const state = isCurrent ? "current" : isAnswered ? "answered" : "unanswered";
          return (
            <button
              className={`nav-pill nav-pill--${state}`}
              key={q.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={ui.navPillAria(index + 1, state)}
              onClick={() => onJump(index)}
            >
              {index + 1}
            </button>
          );
        })}
      </nav>

      {unansweredWarning && (
        <section className="submit-warning" role="alert" ref={submitWarningRef} tabIndex={-1}>
          <div>
            <strong>{ui.unansweredHeading(unansweredWarning.length)}</strong>
            <p>{ui.unansweredList(unansweredWarning)}</p>
          </div>
          <div>
            <button
              className="primary-button"
              type="button"
              onClick={() => {
                onDismissSubmitWarning();
                onJumpNextUnanswered();
              }}
            >
              {ui.goToFirstUnanswered}
            </button>
            <button className="secondary-button" type="button" onClick={onDismissSubmitWarning}>
              {ui.stayHere}
            </button>
            <button className="secondary-button" type="button" onClick={onSubmitAnyway}>
              {ui.submitAnyway}
            </button>
          </div>
        </section>
      )}

      <section className="question-panel">
        <div className="question-meta">
          <span>{ui.questionIndexMeta(currentIndex + 1, questionCount)}</span>
          <span>{getTopicLabel(question.topic, locale)}</span>
          <span>{getDifficultyLabel(question.difficulty, locale)}</span>
          <span aria-label={ui.estimatedTimeAria}>
            {ui.estimatedTimeText(question.estimatedSeconds)}
          </span>
        </div>
        <h1 ref={questionHeadingRef} tabIndex={-1}>
          {question.prompt}
        </h1>

        <div className="choices" aria-label={ui.answerChoicesAria} onKeyDown={handleAnswerKeyDown}>
          {question.choices.map((choice, index) => {
            const isSelected = answer?.choiceId === choice.id;
            const showCorrect = isPracticeFeedbackVisible && choice.id === question.correctChoiceId;
            const showWrong = isPracticeFeedbackVisible && isSelected && !isCorrect;
            return (
              <button
                className={[
                  "choice-button",
                  isSelected ? "selected" : "",
                  showCorrect ? "correct" : "",
                  showWrong ? "wrong" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={choice.id}
                ref={(button) => {
                  answerButtonRefs.current[index] = button;
                }}
                type="button"
                aria-label={
                  shortcutModeEnabled
                    ? ui.choiceAriaShortcut(choice.id, index + 1, choice.text)
                    : ui.choiceAriaPlain(choice.id, choice.text)
                }
                disabled={isAnswerLocked}
                onClick={() => onAnswer(choice.id)}
              >
                <span className="choice-letter">
                  {choice.id}
                  {shortcutModeEnabled && <small aria-hidden="true">{index + 1}</small>}
                </span>
                <span>{choice.text}</span>
              </button>
            );
          })}
        </div>

        {isPracticeFeedbackVisible && (
          <div
            className={isCorrect ? "feedback correct-feedback" : "feedback wrong-feedback"}
            aria-live="polite"
          >
            <strong>{isCorrect ? ui.correct : ui.incorrect}</strong>
            <p>
              {ui.correctAnswerPrefix}: {question.correctChoiceId}.{" "}
              {getChoiceText(question, question.correctChoiceId, locale)}
            </p>
            <p>{question.explanation}</p>
          </div>
        )}

        {keyboardTipDismissed || !shortcutModeEnabled ? (
          <button
            className="shortcut-reminder"
            type="button"
            onClick={onOpenShortcuts}
            aria-label={ui.showShortcutsAria}
          >
            {ui.shortcutsButton}
          </button>
        ) : (
          <div className="keyboard-tip">
            <p>{ui.keyboardTipBody}</p>
            <button
              type="button"
              className="secondary-button compact-button"
              onClick={onDismissKeyboardTip}
            >
              {ui.gotIt}
            </button>
            <button
              type="button"
              className="utility-button compact-button"
              onClick={onOpenShortcuts}
              aria-label={ui.showShortcutsAria}
            >
              {ui.shortcutsButton}
            </button>
          </div>
        )}

        <div className="confidence-block">
          <span className="control-label">{ui.confidenceHeading}</span>
          <div
            className="confidence-options"
            aria-label={ui.confidenceRatingAria}
            onKeyDown={handleConfidenceKeyDown}
          >
            {([1, 2, 3] as Confidence[]).map((confidence, index) => {
              const shortcut = CONFIDENCE_SHORTCUTS.find(
                (definition) => definition.confidence === confidence
              );
              const label = getConfidenceName(confidence, locale);
              return (
                <button
                  className={currentConfidence === confidence ? "active" : ""}
                  key={confidence}
                  ref={(button) => {
                    confidenceButtonRefs.current[index] = button;
                  }}
                  type="button"
                  aria-label={
                    shortcutModeEnabled
                      ? ui.confidenceAriaShortcut(label, shortcut?.ariaKeys ?? "")
                      : ui.confidenceAriaPlain(label)
                  }
                  aria-pressed={currentConfidence === confidence}
                  disabled={isAnswerLocked}
                  onClick={() => onConfidence(confidence)}
                >
                  <span>{getConfidenceLabel(confidence, locale)}</span>
                  {shortcutModeEnabled && shortcut && (
                    <span className="shortcut-badge" aria-hidden="true">
                      {shortcut.keys}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="question-actions">
          <button
            className="secondary-button"
            type="button"
            disabled={currentIndex === 0}
            onClick={() => onMove(-1)}
            aria-label={ui.previousAria}
            title={ui.previousAria}
          >
            <span>{ui.previous}</span>
            <span className="shortcut-badge shortcut-badge--navigation" aria-hidden="true">
              ←
            </span>
          </button>
          {hasUnanswered ? (
            <button
              className="secondary-button"
              type="button"
              onClick={onJumpNextUnanswered}
              aria-label={ui.nextUnansweredAria}
              title={ui.nextUnansweredAria}
            >
              <span>{ui.nextUnanswered}</span>
              <span className="shortcut-badge shortcut-badge--navigation" aria-hidden="true">
                Shift+→
              </span>
            </button>
          ) : (
            <span className="answered-pill">{ui.allAnswered}</span>
          )}
          <button
            className="secondary-button"
            type="button"
            disabled={currentIndex === questionCount - 1}
            onClick={() => onMove(1)}
            aria-label={ui.nextAria}
            title={ui.nextAria}
          >
            <span>{ui.next}</span>
            <span className="shortcut-badge shortcut-badge--navigation" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}

type ResultsViewProps = {
  attempt: Attempt;
  allReviews: QuestionReview[];
  confidenceSummary: ConfidenceSummary;
  correctCount: number;
  questions: Question[];
  timingSummary?: TimingSummary;
  wrongReviews: QuestionReview[];
  themeToggle: ReactNode;
  onFullMock: () => void;
  onDrillWeakest: (topic: Topic) => void;
  onFrameworks: () => void;
  onHome: () => void;
};

function ResultsView({
  attempt,
  allReviews,
  confidenceSummary,
  correctCount,
  questions,
  timingSummary,
  wrongReviews,
  themeToggle,
  onFullMock,
  onDrillWeakest,
  onFrameworks,
  onHome,
}: ResultsViewProps) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const weakestTopic = attempt.score.weakestTopic;
  const falseConfidenceCount = confidenceSummary.falseConfidence.length;
  const luckyCorrectCount = confidenceSummary.luckyCorrect.length;
  const needsDrillCount = confidenceSummary.needsDrill.length;
  const unansweredCount = wrongReviews.filter((review) => !review.chosenChoiceId).length;
  const frameworkCue = getFrameworkCue(weakestTopic, locale);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const shareOpenerRef = useRef<HTMLButtonElement>(null);

  const closeShareDialog = useCallback(() => {
    setIsShareDialogOpen(false);
    window.setTimeout(() => {
      shareOpenerRef.current?.focus();
    }, 0);
  }, []);

  return (
    <div className="stack">
      <header className="top-header">
        <div>
          <h1>{ui.resultsTitle}</h1>
          <p>
            {getModeLabel(attempt.mode, locale)} · {getFeedbackModeLabel(attempt.feedbackMode, locale)}{" "}
            · {formatLocaleDuration(attempt.durationSeconds, locale)}
          </p>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button className="secondary-button" type="button" onClick={onHome}>
            {ui.missingResultCta}
          </button>
        </div>
      </header>

      <section className="result-summary">
        <div className="score-card">
          <span>{ui.scoreLabel}</span>
          <strong>
            {attempt.score.correctCount}/{attempt.score.totalCount}
          </strong>
          <span>{attempt.score.percent}%</span>
        </div>
        <div className="score-card">
          <span>{ui.weakestTopicLabel}</span>
          <strong>
            {attempt.score.weakestTopic
              ? getTopicLabel(attempt.score.weakestTopic, locale)
              : ui.noneText}
          </strong>
          <span>{ui.wrongCountText(wrongReviews.length)}</span>
        </div>
      </section>

      <section className="panel next-plan-panel">
        <div className="section-heading">
          <h2>{ui.next10Title}</h2>
          <span>{wrongReviews.length ? ui.next10FixRisk : ui.next10ProtectBaseline}</span>
        </div>
        <div className="confidence-insights" aria-label={ui.confidenceSummaryAria}>
          <div>
            <strong>{falseConfidenceCount}</strong>
            <span>{ui.falseConfidence}</span>
          </div>
          <div>
            <strong>{luckyCorrectCount}</strong>
            <span>{ui.luckyCorrect}</span>
          </div>
          <div>
            <strong>{needsDrillCount}</strong>
            <span>{ui.needsDrill}</span>
          </div>
        </div>
        <div className="next-plan-list">
          <div className="next-plan-item">
            <span>1</span>
            <div>
              <strong>
                {weakestTopic
                  ? ui.drillTopicTitle(getTopicLabel(weakestTopic, locale))
                  : ui.runAnotherExamMockTitle}
              </strong>
              <p>{weakestTopic ? ui.drillWeakestCopy : ui.noWeakTopicCopy}</p>
            </div>
            {weakestTopic ? (
              <button
                className="primary-button compact-button"
                type="button"
                onClick={() => onDrillWeakest(weakestTopic)}
              >
                {ui.startDrill}
              </button>
            ) : (
              <button className="primary-button compact-button" type="button" onClick={onFullMock}>
                {ui.startMock}
              </button>
            )}
          </div>

          <div className="next-plan-item">
            <span>2</span>
            <div>
              <strong>
                {falseConfidenceCount
                  ? ui.fixConfidentMissesTitle(falseConfidenceCount)
                  : ui.reviewMissesByRiskTitle}
              </strong>
              <p>
                {falseConfidenceCount
                  ? ui.fixConfidentMissesCopy
                  : wrongReviews.length
                    ? ui.wrongSortedByRiskCopy
                    : ui.noMistakesCopy}
              </p>
            </div>
            <span className="plan-metric">{ui.highRiskMetric(falseConfidenceCount)}</span>
          </div>

          <div className="next-plan-item">
            <span>3</span>
            <div>
              <strong>{ui.refreshCueTitle(frameworkCue)}</strong>
              <p>{ui.skimChecklistCopy(unansweredCount)}</p>
            </div>
            <button className="secondary-button compact-button" type="button" onClick={onFrameworks}>
              {ui.headerFrameworks}
            </button>
          </div>
        </div>
      </section>

      <section className="panel scoring-guide scoring-guide--compact">
        <div className="section-heading">
          <h2>{ui.howCalculatedTitle}</h2>
          <span>{ui.howCalculatedSub}</span>
        </div>
        <p>{ui.howCalculatedBody}</p>
      </section>

      {timingSummary?.hasTiming && <TimingSummaryPanel summary={timingSummary} />}

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.topicBreakdownTitle}</h2>
          <span>{ui.questionsCountText(attempt.score.totalCount)}</span>
        </div>
        <div className="breakdown-table" role="table" aria-label={ui.topicBreakdownAria}>
          <div className="breakdown-row header" role="row">
            <span>{ui.colTopic}</span>
            <span>
              <span className="breakdown-label-full">{ui.colCorrect}</span>
              <span className="breakdown-label-short">{ui.colCorrectShort}</span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colTotal}</span>
              <span className="breakdown-label-short">{ui.colTotalShort}</span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colPercent}</span>
              <span className="breakdown-label-short">{ui.colPercentShort}</span>
            </span>
          </div>
          {TOPIC_ORDER.map((topic) => {
            const score = attempt.score.topicBreakdown[topic];
            if (!score) return null;
            return (
              <div className="breakdown-row" key={topic} role="row">
                <span>{getTopicLabel(topic, locale)}</span>
                <span>{score.correct}</span>
                <span>{score.total}</span>
                <span>{score.percent}%</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.mistakesToFixTitle}</h2>
          <span>{ui.mistakesToFixSub(falseConfidenceCount, correctCount)}</span>
        </div>

        {wrongReviews.length === 0 ? (
          <p className="empty-state">{ui.noWrongAnswersBody}</p>
        ) : (
          <div className="review-list">
            {wrongReviews.map((review) => (
              <WrongReviewCard key={review.questionId} review={review} />
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.luckyCorrectReviewTitle}</h2>
          <span>{ui.luckyCorrectSub(luckyCorrectCount)}</span>
        </div>

        {luckyCorrectCount === 0 ? (
          <p className="empty-state">{ui.noLuckyCorrectBody}</p>
        ) : (
          <div className="review-list review-list--compact">
            {confidenceSummary.luckyCorrect.slice(0, 5).map((review) => (
              <CalibrationReviewCard key={review.questionId} review={review} />
            ))}
          </div>
        )}
      </section>

      <DiscoveryPulsePanel
        surface="results"
        contextId={attempt.id}
        modeOrCaseId={attempt.mode}
      />

      <div className="result-actions">
        {weakestTopic ? (
          <button
            className="primary-button"
            type="button"
            onClick={() => onDrillWeakest(weakestTopic)}
          >
            {ui.drillWeakestTopicCta}
          </button>
        ) : (
          <button className="primary-button" type="button" onClick={onFullMock}>
            {ui.startAnotherMockCta}
          </button>
        )}
        {weakestTopic && (
          <button className="secondary-button" type="button" onClick={onFullMock}>
            {ui.startAnotherMockCta}
          </button>
        )}
        <button className="secondary-button" type="button" onClick={onFrameworks}>
          {ui.refreshFrameworks}
        </button>
        <button
          className="secondary-button"
          type="button"
          ref={shareOpenerRef}
          onClick={() => setIsShareDialogOpen(true)}
        >
          {ui.shareForReviewCta}
        </button>
        <button className="secondary-button" type="button" onClick={onHome}>
          {ui.missingResultCta}
        </button>
      </div>

      {isShareDialogOpen && (
        <ShareReviewDialog
          attempt={attempt}
          questions={questions}
          reviews={allReviews}
          onClose={closeShareDialog}
        />
      )}
    </div>
  );
}

function TimingSummaryPanel({ summary }: { summary: TimingSummary }) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const slowestMiss = summary.slowestMisses[0];
  const overInvested = summary.overInvestedQuestions[0];

  return (
    <section className="panel timing-panel">
      <div className="section-heading">
        <h2>{ui.pacingTitle}</h2>
        <span>{ui.pacingSub}</span>
      </div>
      <div className="timing-grid">
        <div>
          <strong>{ui.slowestMissedLabel}</strong>
          <p>
            {slowestMiss
              ? formatTimingLineShort(slowestMiss, locale)
              : ui.slowestMissedEmpty}
          </p>
        </div>
        <div>
          <strong>{ui.overInvestedLabel}</strong>
          <p>
            {overInvested
              ? ui.overInvestedLine(
                  overInvested.attemptQuestionNumber,
                  formatLocaleDuration(overInvested.totalVisibleSeconds, locale),
                  overInvested.estimatedSeconds
                )
              : ui.overInvestedEmpty}
          </p>
        </div>
        <div>
          <strong>{ui.unansweredExpiredLabel}</strong>
          <p>
            {summary.unansweredTimeExpired
              ? ui.unansweredExpiredYes
              : ui.unansweredExpiredNo}
          </p>
        </div>
      </div>
      <p className="timing-caveat">{summary.pacingCaveat}</p>
    </section>
  );
}

function ShareReviewDialog({
  attempt,
  questions,
  reviews,
  onClose,
}: {
  attempt: Attempt;
  questions: Question[];
  reviews: QuestionReview[];
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const testConditionOptions = getTestConditionOptions(locale);
  const dialogRef = useRef<HTMLDivElement>(null);
  const copyButtonRef = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLTextAreaElement>(null);
  const defaultContext = useMemo(
    () => getDefaultShareContext(attempt, locale),
    [attempt, locale]
  );
  const [identityMode, setIdentityMode] =
    useState<ShareCandidateContext["identityMode"]>(defaultContext.identityMode);
  const [displayLabel, setDisplayLabel] = useState(defaultContext.displayLabel ?? "");
  const [targetRoleOrAssessment, setTargetRoleOrAssessment] = useState(
    defaultContext.targetRoleOrAssessment
  );
  const [feedbackRequest, setFeedbackRequest] = useState(defaultContext.feedbackRequest);
  const [testConditions, setTestConditions] = useState<ShareCandidateContext["testConditions"]>(
    defaultContext.testConditions
  );
  const [deadline, setDeadline] = useState(defaultContext.deadline ?? "");
  const [targetCompanyOrProductArea, setTargetCompanyOrProductArea] = useState(
    defaultContext.targetCompanyOrProductArea ?? ""
  );
  const [selfAssessment, setSelfAssessment] = useState(defaultContext.selfAssessment ?? "");
  const [seniorQuestion, setSeniorQuestion] = useState(defaultContext.seniorQuestion ?? "");
  const [detailPreset, setDetailPreset] = useState<ShareDetailPreset>("safe_summary");
  const [isContextOpen, setIsContextOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [ttlDays, setTtlDays] = useState<7 | 14>(14);
  const [hostedConsent, setHostedConsent] = useState(false);
  const [hostedLoading, setHostedLoading] = useState(false);
  const [hostedRevoking, setHostedRevoking] = useState(false);
  const [hostedReceipt, setHostedReceipt] = useState<HostedShareReceipt | null>(null);
  const [hostedStatus, setHostedStatus] = useState("");
  const [hostedIsError, setHostedIsError] = useState(false);
  const ttlSelectId = useId();
  const consentCheckboxId = useId();
  const hostedUrlInputId = useId();
  const prevLocaleRef = useRef(locale);

  useEffect(() => {
    if (prevLocaleRef.current === locale) return;
    const prevDefaults = getDefaultShareContext(attempt, prevLocaleRef.current);
    const nextDefaults = getDefaultShareContext(attempt, locale);
    setTargetRoleOrAssessment((curr) =>
      curr === prevDefaults.targetRoleOrAssessment ? nextDefaults.targetRoleOrAssessment : curr
    );
    setFeedbackRequest((curr) =>
      curr === prevDefaults.feedbackRequest ? nextDefaults.feedbackRequest : curr
    );
    prevLocaleRef.current = locale;
  }, [attempt, locale]);

  useEffect(() => {
    copyButtonRef.current?.focus({ preventScroll: true });
  }, []);

  const currentPacket = useMemo(() => {
    const context: ShareCandidateContext = {
      identityMode,
      displayLabel,
      targetRoleOrAssessment,
      feedbackRequest,
      testConditions,
      deadline,
      targetCompanyOrProductArea,
      selfAssessment,
      seniorQuestion,
    };

    return buildShareReviewPacket({
      attempt,
      questions,
      reviews,
      context,
      options: { detailPreset },
      locale,
    });
  }, [
    attempt,
    deadline,
    detailPreset,
    displayLabel,
    feedbackRequest,
    identityMode,
    locale,
    questions,
    reviews,
    selfAssessment,
    seniorQuestion,
    targetCompanyOrProductArea,
    targetRoleOrAssessment,
    testConditions,
  ]);

  const markdownPreview = useMemo(
    () => renderShareReviewMarkdown(currentPacket, locale),
    [currentPacket, locale]
  );

  const handleDetailPresetChange = (nextPreset: ShareDetailPreset) => {
    if (nextPreset === detailPreset) return;
    setDetailPreset(nextPreset);
    setHostedConsent(false);
    setHostedStatus("");
    setHostedIsError(false);
  };

  const handleCreateHostedLink = async () => {
    if (!hostedConsent || hostedLoading) return;
    setHostedLoading(true);
    setHostedStatus("");
    setHostedIsError(false);
    try {
      const response = await fetch("/api/share-packets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packet: currentPacket,
          consentAccepted: true,
          seniorBriefDetailConsent: detailPreset === "senior_brief" ? hostedConsent : false,
          ttlDays,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        shareId?: string;
        deleteToken?: string;
        url?: string;
        expiresAt?: string;
        createdAt?: string;
        detailPreset?: "safe_summary" | "senior_brief";
      };

      if (response.status === 503 && data.code === "storage_unavailable") {
        setHostedStatus(ui.hostedShare.unavailableStatus);
        setHostedIsError(false);
        return;
      }

      if (
        !response.ok ||
        !data.ok ||
        !data.shareId ||
        !data.deleteToken ||
        !data.url ||
        !data.expiresAt ||
        !data.createdAt
      ) {
        setHostedStatus(ui.hostedShare.createErrorStatus);
        setHostedIsError(true);
        return;
      }

      const receipt: HostedShareReceipt = {
        shareId: data.shareId,
        deleteToken: data.deleteToken,
        url: data.url,
        expiresAt: data.expiresAt,
        createdAt: data.createdAt,
        detailPreset: data.detailPreset ?? detailPreset,
      };
      saveHostedShareReceipt(receipt);
      setHostedReceipt(receipt);
      trackTelemetry({
        eventName: "share_link_create",
        surface: "shared_review",
        locale,
        properties: { mode: attempt.mode, detailPreset: receipt.detailPreset },
      });
    } catch {
      setHostedStatus(ui.hostedShare.createErrorStatus);
      setHostedIsError(true);
    } finally {
      setHostedLoading(false);
    }
  };

  const handleCopyHostedLink = async () => {
    if (!hostedReceipt?.url) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(hostedReceipt.url);
      setHostedStatus(ui.hostedShare.copiedLink);
      setHostedIsError(false);
    } catch {
      setHostedStatus(ui.copyFailed);
      setHostedIsError(true);
    }
  };

  const handleRevokeHostedLink = async () => {
    if (!hostedReceipt || hostedRevoking) return;
    setHostedRevoking(true);
    setHostedStatus("");
    setHostedIsError(false);
    try {
      const response = await fetch(
        `/api/share-packets/${encodeURIComponent(hostedReceipt.shareId)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${hostedReceipt.deleteToken}`,
          },
        }
      );
      if (!response.ok) {
        setHostedStatus(ui.hostedShare.revokeErrorStatus);
        setHostedIsError(true);
        return;
      }
      removeHostedShareReceipt(hostedReceipt.shareId);
      setHostedReceipt(null);
      setHostedStatus(ui.hostedShare.revokedStatus);
      setHostedIsError(false);
      trackTelemetry({
        eventName: "share_link_revoke",
        surface: "shared_review",
        locale,
      });
    } catch {
      setHostedStatus(ui.hostedShare.revokeErrorStatus);
      setHostedIsError(true);
    } finally {
      setHostedRevoking(false);
    }
  };

  const handleCopy = async () => {
    if (!markdownPreview) return;

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(markdownPreview);
      setCopyStatus(ui.copiedPacket);
      trackTelemetry({
        eventName: "share_packet_copy",
        surface: "shared_review",
        locale,
        properties: {
          mode: attempt.mode,
          detailPreset,
        },
      });
    } catch {
      previewRef.current?.focus();
      previewRef.current?.select();
      setCopyStatus(ui.copyFailed);
    }
  };

  return (
    <ModalOverlay
      className="share-dialog"
      dialogRef={dialogRef}
      labelledBy="share-dialog-title"
      onClose={onClose}
      onKeyDown={(event) => trapFocusInDialog(event, dialogRef.current)}
    >
      <div className="share-dialog-header">
        <div>
          <h2 id="share-dialog-title">{ui.shareDialogTitle}</h2>
          <p>{ui.shareDialogSub}</p>
        </div>
      </div>

      <div className="share-ready-panel">
        <div className="share-ready-copy">
          <strong>{ui.readyToCopyTitle}</strong>
          <span>{ui.readyToCopySub}</span>
        </div>
        <button
          className="primary-button"
          type="button"
          ref={copyButtonRef}
          onClick={handleCopy}
        >
          {ui.copyPacket}
        </button>
      </div>

      <div className="share-detail-setting">
        <span className="control-label">{ui.detailPresetLabel}</span>
        <div className="segmented-control" aria-label={ui.detailPresetLabel}>
          <button
            type="button"
            className={detailPreset === "safe_summary" ? "active" : ""}
            aria-pressed={detailPreset === "safe_summary"}
            onClick={() => handleDetailPresetChange("safe_summary")}
          >
            {ui.safeSummary}
          </button>
          <button
            type="button"
            className={detailPreset === "senior_brief" ? "active" : ""}
            aria-pressed={detailPreset === "senior_brief"}
            onClick={() => handleDetailPresetChange("senior_brief")}
          >
            {ui.seniorBrief}
          </button>
        </div>
        <p>{ui.detailPresetHelp}</p>
      </div>

      <section className="share-hosted-card" aria-label={ui.hostedShare.sectionTitle}>
        <div className="share-hosted-head">
          <div>
            <strong>{ui.hostedShare.sectionTitle}</strong>
            <p>{ui.hostedShare.sectionSub}</p>
          </div>
          <div className="share-hosted-ttl">
            <label className="control-label" htmlFor={ttlSelectId}>
              {ui.hostedShare.ttlLabel}
            </label>
            <select
              id={ttlSelectId}
              value={ttlDays}
              onChange={(event) => setTtlDays(Number(event.target.value) === 7 ? 7 : 14)}
            >
              <option value={14}>{ui.hostedShare.ttl14}</option>
              <option value={7}>{ui.hostedShare.ttl7}</option>
            </select>
          </div>
        </div>

        <label className="share-consent-row" htmlFor={consentCheckboxId}>
          <input
            id={consentCheckboxId}
            type="checkbox"
            checked={hostedConsent}
            onChange={(event) => setHostedConsent(event.target.checked)}
          />
          <span>
            {detailPreset === "senior_brief"
              ? ui.hostedShare.consentSeniorBrief
              : ui.hostedShare.consentSafe}
          </span>
        </label>

        <div className="share-hosted-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={!hostedConsent || hostedLoading}
            onClick={handleCreateHostedLink}
          >
            {hostedLoading ? ui.hostedShare.creatingButton : ui.hostedShare.createButton}
          </button>
        </div>

        {hostedReceipt && (
          <div className="share-hosted-created">
            <label className="control-label" htmlFor={hostedUrlInputId}>
              {ui.hostedShare.createdUrlLabel}
            </label>
            <div className="share-hosted-link-row">
              <input
                id={hostedUrlInputId}
                type="text"
                readOnly
                value={hostedReceipt.url}
              />
              <button
                type="button"
                className="secondary-button"
                onClick={handleCopyHostedLink}
              >
                {ui.hostedShare.copyLinkButton}
              </button>
              <button
                type="button"
                className="secondary-button"
                disabled={hostedRevoking}
                onClick={handleRevokeHostedLink}
              >
                {hostedRevoking ? ui.hostedShare.revokingButton : ui.hostedShare.revokeButton}
              </button>
            </div>
            <p className="share-hosted-expiry">
              {ui.hostedShare.expiresPrefix}:{" "}
              {formatLocaleDateTime(hostedReceipt.expiresAt, locale)}
            </p>
          </div>
        )}

        {hostedStatus && (
          <p
            className={`share-hosted-status${hostedIsError ? " share-hosted-status--error" : ""}`}
            role="status"
            aria-live="polite"
          >
            {hostedStatus}
          </p>
        )}
      </section>

      <div className="share-context-toggle">
        <div>
          <strong>{ui.seniorContextTitle}</strong>
          <span>{ui.seniorContextSub}</span>
        </div>
        <button
          className="secondary-button compact-button"
          type="button"
          aria-expanded={isContextOpen}
          onClick={() => setIsContextOpen((isOpen) => !isOpen)}
        >
          {isContextOpen ? ui.hideSeniorContext : ui.addSeniorContext}
        </button>
      </div>

      {isContextOpen && (
        <div className="share-optional-context">
          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.targetRoleLabel}</span>
              <input
                value={targetRoleOrAssessment}
                onChange={(event) => setTargetRoleOrAssessment(event.target.value)}
                placeholder={ui.targetRolePlaceholder}
              />
            </label>

            <label className="control-block">
              <span className="control-label">{ui.testConditionsLabel}</span>
              <select
                value={testConditions}
                onChange={(event) =>
                  setTestConditions(event.target.value as ShareCandidateContext["testConditions"])
                }
              >
                {testConditionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="control-block">
            <span className="control-label">{ui.feedbackRequestLabel}</span>
            <textarea
              value={feedbackRequest}
              onChange={(event) => setFeedbackRequest(event.target.value)}
              placeholder={ui.feedbackRequestPlaceholder}
              rows={3}
            />
          </label>

          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.shareIdentityLabel}</span>
              <select
                aria-label={ui.shareIdentityLabel}
                value={identityMode}
                onChange={(event) =>
                  setIdentityMode(event.target.value as ShareCandidateContext["identityMode"])
                }
              >
                <option value="anonymous">{ui.anonymousCandidate}</option>
                <option value="display_label">{ui.displayLabelOption}</option>
              </select>
            </label>

            {identityMode === "display_label" && (
              <label className="control-block">
                <span className="control-label">{ui.displayLabelTitle}</span>
                <input
                  value={displayLabel}
                  onChange={(event) => setDisplayLabel(event.target.value)}
                  placeholder={ui.displayLabelPlaceholder}
                />
              </label>
            )}
          </div>

          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.deadlineLabel}</span>
              <input
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                placeholder="2026-06-01"
              />
            </label>
            <label className="control-block">
              <span className="control-label">{ui.companyAreaLabel}</span>
              <input
                value={targetCompanyOrProductArea}
                onChange={(event) => setTargetCompanyOrProductArea(event.target.value)}
                placeholder={ui.companyAreaPlaceholder}
              />
            </label>
          </div>

          <div className="share-form-grid">
            <label className="control-block">
              <span className="control-label">{ui.selfAssessmentLabel}</span>
              <textarea
                value={selfAssessment}
                onChange={(event) => setSelfAssessment(event.target.value)}
                rows={3}
              />
            </label>
            <label className="control-block">
              <span className="control-label">{ui.seniorQuestionLabel}</span>
              <textarea
                value={seniorQuestion}
                onChange={(event) => setSeniorQuestion(event.target.value)}
                rows={3}
              />
            </label>
          </div>
        </div>
      )}

      <label className="control-block">
        <span className="control-label">{ui.markdownPreviewLabel}</span>
        <textarea
          ref={previewRef}
          className="share-preview"
          value={markdownPreview}
          readOnly
          rows={12}
        />
      </label>

      <p className="share-copy-status" role="status" aria-live="polite">
        {copyStatus}
      </p>

      <div className="share-dialog-actions">
        <button className="secondary-button" type="button" onClick={onClose}>
          {ui.cancel}
        </button>
      </div>
    </ModalOverlay>
  );
}

function WrongReviewCard({ review }: { review: QuestionReview }) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const rawQuestion = QUESTION_BY_ID.get(review.questionId);
  if (!rawQuestion) return null;
  const question = localizeQuestion(rawQuestion, locale);

  return (
    <article className={review.confidence === 3 ? "review-card priority" : "review-card"}>
      <div className="review-card-header">
        <span>{getTopicLabel(review.topic, locale)}</span>
        <strong>{getConfidenceLabel(review.confidence, locale)}</strong>
      </div>
      <h3>{question.prompt}</h3>
      <dl>
        <div>
          <dt>{ui.yourAnswerLabel}</dt>
          <dd>
            {review.chosenChoiceId ? `${review.chosenChoiceId}. ` : ""}
            {getChoiceText(question, review.chosenChoiceId, locale)}
          </dd>
        </div>
        <div>
          <dt>{ui.correctAnswerPrefix}</dt>
          <dd>
            {review.correctChoiceId}. {getChoiceText(question, review.correctChoiceId, locale)}
          </dd>
        </div>
      </dl>
      <p>{question.explanation}</p>
      <div className="tag-list">
        {review.conceptTags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
    </article>
  );
}

function CalibrationReviewCard({ review }: { review: QuestionReview }) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const rawQuestion = QUESTION_BY_ID.get(review.questionId);
  if (!rawQuestion) return null;
  const question = localizeQuestion(rawQuestion, locale);

  return (
    <article className="review-card calibration">
      <div className="review-card-header">
        <span>{getTopicLabel(review.topic, locale)}</span>
        <strong>{getConfidenceLabel(review.confidence, locale)}</strong>
      </div>
      <h3>{question.prompt}</h3>
      <p>
        {ui.correctAnswerPrefix}: {review.correctChoiceId}.{" "}
        {getChoiceText(question, review.correctChoiceId, locale)}
      </p>
      <p>{question.explanation}</p>
      <div className="tag-list">
        {review.conceptTags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
    </article>
  );
}

function SharedReviewView({
  shareId,
  themeToggle,
  onBack,
}: {
  shareId?: string;
  themeToggle: ReactNode;
  onBack: () => void;
}) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const [rawPacket, setRawPacket] = useState("");
  const [packet, setPacket] = useState<ShareReviewPacket | null>(null);
  const [hasParseError, setHasParseError] = useState(false);
  const [hostedState, setHostedState] = useState<"idle" | "loading" | "loaded" | "unavailable">(
    shareId ? "loading" : "idle"
  );
  const [hostedExpiresAt, setHostedExpiresAt] = useState<string>("");
  const [creatorReceipt, setCreatorReceipt] = useState<HostedShareReceipt | null>(null);
  const [revokingHosted, setRevokingHosted] = useState(false);
  const [revokeError, setRevokeError] = useState("");

  useEffect(() => {
    if (!shareId) {
      setHostedState("idle");
      setHostedExpiresAt("");
      setCreatorReceipt(null);
      return;
    }

    const controller = new AbortController();
    setHostedState("loading");
    setRevokeError("");
    setPacket(null);

    void fetch(`/api/share-packets/${encodeURIComponent(shareId)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          ok?: boolean;
          expiresAt?: string;
          packet?: ShareReviewPacket;
        };
        if (controller.signal.aborted) return;
        if (!response.ok || !data.ok || !data.packet) {
          setHostedState("unavailable");
          setPacket(null);
          return;
        }
        setPacket(data.packet);
        setHostedExpiresAt(data.expiresAt ?? "");
        setCreatorReceipt(findHostedShareReceipt(shareId) ?? null);
        setHostedState("loaded");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setHostedState("unavailable");
        setPacket(null);
      });

    return () => controller.abort();
  }, [shareId]);

  const handleRevokeActiveHostedLink = async () => {
    if (!shareId || !creatorReceipt || revokingHosted) return;
    setRevokingHosted(true);
    setRevokeError("");
    try {
      const response = await fetch(`/api/share-packets/${encodeURIComponent(shareId)}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${creatorReceipt.deleteToken}`,
        },
      });
      if (!response.ok) {
        setRevokeError(ui.hostedShare.revokeErrorStatus);
        return;
      }
      removeHostedShareReceipt(shareId);
      setCreatorReceipt(null);
      setPacket(null);
      setHostedState("unavailable");
      trackTelemetry({
        eventName: "share_link_revoke",
        surface: "shared_review",
        locale,
      });
    } catch {
      setRevokeError(ui.hostedShare.revokeErrorStatus);
    } finally {
      setRevokingHosted(false);
    }
  };

  const renderPacket = () => {
    const parsed = parseShareReviewPacketText(rawPacket);
    if (!parsed.ok) {
      setPacket(null);
      setHasParseError(true);
      return;
    }

    setHostedState("idle");
    setPacket(parsed.packet);
    setHasParseError(false);
  };

  return (
    <div className="stack">
      <header className="top-header">
        <div>
          <h1>{ui.sharedReviewTitle}</h1>
          <p>{ui.sharedReviewSub}</p>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button className="secondary-button" type="button" onClick={onBack}>
            {ui.missingResultCta}
          </button>
        </div>
      </header>

      {hostedState === "loading" && (
        <section className="panel hosted-share-banner" role="status" aria-live="polite">
          <p>{ui.hostedShare.loadingBanner}</p>
        </section>
      )}

      {hostedState === "unavailable" && (
        <section className="panel hosted-share-banner" role="status" aria-live="polite">
          <p>{ui.hostedShare.unavailableBanner}</p>
        </section>
      )}

      {hostedState === "loaded" && hostedExpiresAt && (
        <section className="panel hosted-share-banner hosted-share-banner--active">
          <p>{ui.hostedShare.activeBanner(formatLocaleDateTime(hostedExpiresAt, locale))}</p>
          {creatorReceipt && (
            <button
              type="button"
              className="secondary-button compact-button"
              disabled={revokingHosted}
              onClick={handleRevokeActiveHostedLink}
            >
              {revokingHosted ? ui.hostedShare.revokingButton : ui.hostedShare.revokeButton}
            </button>
          )}
          {revokeError && (
            <p className="import-error" role="alert">
              {revokeError}
            </p>
          )}
        </section>
      )}

      <section className="panel shared-review-input">
        <label className="control-block">
          <span className="control-label">{ui.reviewPacketLabel}</span>
          <textarea
            value={rawPacket}
            onChange={(event) => setRawPacket(event.target.value)}
            rows={10}
          />
        </label>
        <div className="result-actions">
          <button className="primary-button" type="button" onClick={renderPacket}>
            {ui.renderReviewButton}
          </button>
        </div>
        {hasParseError && (
          <p className="import-error" role="alert">
            {ui.parsePacketError}
          </p>
        )}
      </section>

      {packet && <ImportedPacketReview packet={packet} />}
    </div>
  );
}

function ImportedPacketReview({ packet }: { packet: ShareReviewPacket }) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const localizedWeakestTopic = packet.score.weakestTopic
    ? getTopicLabel(packet.score.weakestTopic, locale)
    : packet.score.weakestTopicLabel;

  return (
    <div className="stack shared-review-rendered">
      <section className="result-summary">
        <div className="score-card">
          <span>{ui.scoreLabel}</span>
          <strong>
            {packet.score.correctCount}/{packet.score.totalCount}
          </strong>
          <span>{packet.score.percent}%</span>
        </div>
        <div className="score-card">
          <span>{ui.weakestTopicLabel}</span>
          <strong>{localizedWeakestTopic ?? ui.noneText}</strong>
          <span>{ui.confidentWrongText(packet.score.highConfidenceWrongCount)}</span>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.contextHeading}</h2>
          <span>
            {packet.detailPreset === "senior_brief" ? ui.seniorBrief : ui.safeSummary}
          </span>
        </div>
        <div className="shared-context-grid">
          <div>
            <strong>{ui.candidateLabel}</strong>
            <span>{packet.candidateContext.displayLabel}</span>
          </div>
          <div>
            <strong>{ui.targetLabel}</strong>
            <span>{packet.candidateContext.targetRoleOrAssessment}</span>
          </div>
          <div>
            <strong>{ui.feedbackRequestLabel}</strong>
            <span>{packet.candidateContext.feedbackRequest}</span>
          </div>
          <div>
            <strong>{ui.attemptLabel}</strong>
            <span>
              {getModeLabel(packet.attempt.mode, locale)} ·{" "}
              {getFeedbackModeLabel(packet.attempt.feedbackMode, locale)}
            </span>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.topicBreakdownTitle}</h2>
          <span>{ui.questionsCountText(packet.attempt.totalQuestions)}</span>
        </div>
        <div className="breakdown-table" role="table" aria-label={ui.topicBreakdownAria}>
          <div className="breakdown-row header" role="row">
            <span>{ui.colTopic}</span>
            <span>
              <span className="breakdown-label-full">{ui.colCorrect}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colCorrectShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colTotal}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colTotalShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colPercent}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colPercentShort}
              </span>
            </span>
          </div>
          {packet.topics.map((topic) => (
            <div className="breakdown-row" key={topic.topic} role="row">
              <span>{getTopicLabel(topic.topic, locale)}</span>
              <span>{topic.correct}</span>
              <span>{topic.total}</span>
              <span>{topic.percent}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.confidenceCalibrationHeading}</h2>
          <span>{ui.falseConfidenceSignals(packet.confidence.falseConfidenceCount)}</span>
        </div>
        <div className="breakdown-table" role="table" aria-label={ui.confidenceCalibrationHeading}>
          <div className="breakdown-row header confidence-breakdown-row" role="row">
            <span>{ui.colConfidence}</span>
            <span>
              <span className="breakdown-label-full">{ui.colCorrect}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colCorrectShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colWrong}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colWrongShort}
              </span>
            </span>
            <span>
              <span className="breakdown-label-full">{ui.colUnanswered}</span>
              <span className="breakdown-label-short" aria-hidden="true">
                {ui.colUnansweredShort}
              </span>
            </span>
          </div>
          {packet.confidence.rows.map((row) => (
            <div className="breakdown-row confidence-breakdown-row" key={row.confidence} role="row">
              <span>{getConfidenceName(row.confidence, locale)}</span>
              <span>{row.correct}</span>
              <span>{row.wrong}</span>
              <span>{row.unanswered}</span>
            </div>
          ))}
        </div>
      </section>

      {packet.timing && <TimingSummaryPanel summary={packet.timing} />}

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.priorityMistakesHeading}</h2>
          <span>{ui.reviewItemsCount(packet.priorityMistakes.length)}</span>
        </div>
        {packet.priorityMistakes.length === 0 ? (
          <p className="empty-state">{ui.noPriorityMistakesImported}</p>
        ) : (
          <div className="review-list">
            {packet.priorityMistakes.map((mistake) => {
              const rawQuestion = QUESTION_BY_ID.get(mistake.questionId);
              const localizedQuestion = rawQuestion ? localizeQuestion(rawQuestion, locale) : null;
              const promptText = mistake.prompt
                ? localizedQuestion?.prompt ?? mistake.prompt
                : undefined;
              const explanationText = mistake.explanation
                ? localizedQuestion?.explanation ?? mistake.explanation
                : undefined;

              return (
                <article className="review-card" key={mistake.questionId}>
                  <div className="review-card-header">
                    <span>
                      {locale === "vi" ? "Câu " : "Q"}
                      {mistake.attemptQuestionNumber} · {getTopicLabel(mistake.topic, locale)}
                    </span>
                    <strong>{getPriorityReasonLabel(mistake.priorityReason, locale)}</strong>
                  </div>
                  {promptText && <h3>{promptText}</h3>}
                  <dl>
                    <div>
                      <dt>{ui.tagsLabel}</dt>
                      <dd>{mistake.conceptTags.join(", ") || ui.noneText}</dd>
                    </div>
                    <div>
                      <dt>{ui.timingLabel}</dt>
                      <dd>
                        {mistake.timingSeconds !== undefined
                          ? formatLocaleDuration(mistake.timingSeconds, locale)
                          : ui.notIncluded}
                      </dd>
                    </div>
                  </dl>
                  {explanationText && <p>{explanationText}</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="section-heading">
          <h2>{ui.reviewerPromptsHeading}</h2>
          <span>{ui.useForDebrief}</span>
        </div>
        <div className="reviewer-prompts">
          {packet.reviewerPrompts.map((prompt) => (
            <p key={prompt}>{prompt}</p>
          ))}
        </div>
      </section>
    </div>
  );
}

function FrameworksView({
  themeToggle,
  onBack,
}: {
  themeToggle: ReactNode;
  onBack: () => void;
}) {
  const { locale } = useLocale();
  const ui = UI_COPY[locale];
  const markdown = getFrameworksMarkdown(locale);
  const lines = markdown.trim().split("\n");
  const sections = lines
    .filter((line) => line.startsWith("## "))
    .map((line) => {
      const title = line.replace("## ", "").trim();
      return { title, slug: slugify(title) };
    });

  return (
    <div className="stack">
      <header className="top-header">
        <div>
          <h1>{ui.frameworksTitle}</h1>
          <p>{ui.frameworksSub}</p>
        </div>
        <div className="header-actions">
          {themeToggle}
          <button className="secondary-button" type="button" onClick={onBack}>
            {ui.missingResultCta}
          </button>
        </div>
      </header>

      <div className="framework-layout">
        <aside className="framework-toc" aria-label={ui.frameworkSectionsAria}>
          <strong>{ui.jumpTo}</strong>
          {sections.map((section) => (
            <a key={section.slug} href={`#${section.slug}`}>
              {section.title}
            </a>
          ))}
        </aside>

        <article className="framework-doc">
          {lines.map((line, index) => {
            if (line.startsWith("# ")) {
              return <h1 key={`${line}-${index}`}>{line.replace("# ", "")}</h1>;
            }
            if (line.startsWith("## ")) {
              const title = line.replace("## ", "").trim();
              return (
                <h2 id={slugify(title)} key={`${line}-${index}`}>
                  {title}
                </h2>
              );
            }
            if (line.startsWith("- ")) {
              return (
                <p className="framework-bullet" key={`${line}-${index}`}>
                  {line.replace(/^-\s+/, "")}
                </p>
              );
            }
            if (!line.trim()) return null;
            return <p key={`${line}-${index}`}>{line}</p>;
          })}
        </article>
      </div>
    </div>
  );
}
