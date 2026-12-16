import type { Question } from "../types";
import { QUESTIONS_VI_CI_IR } from "./questions-vi-ci-ir";
import { QUESTIONS_VI_DI_AB } from "./questions-vi-di-ab";
import { QUESTIONS_VI_PA_DL } from "./questions-vi-pa-dl";
import { QUESTIONS_VI_SEED } from "./questions-vi-seed";
import type { Locale, LocalizedQuestionCopy } from "./types";

export const QUESTIONS_VI: Readonly<Record<string, LocalizedQuestionCopy>> = {
  ...QUESTIONS_VI_SEED,
  ...QUESTIONS_VI_PA_DL,
  ...QUESTIONS_VI_CI_IR,
  ...QUESTIONS_VI_DI_AB,
};

export function localizeQuestion(question: Question, locale: Locale): Question {
  if (locale !== "vi") return question;
  const translated = QUESTIONS_VI[question.id];
  if (!translated) return question;

  return {
    ...question,
    prompt: translated.prompt,
    choices: question.choices.map((choice) => ({
      id: choice.id,
      text: translated.choices[choice.id] ?? choice.text,
    })),
    explanation: translated.explanation,
  };
}
