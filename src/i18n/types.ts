import type { ChoiceId } from "../types";

export type Locale = "en" | "vi";

export type LocalizedQuestionCopy = {
  prompt: string;
  choices: Record<ChoiceId, string>;
  explanation: string;
};
