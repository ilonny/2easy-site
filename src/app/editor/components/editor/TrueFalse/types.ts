"use client";

export type TTrueFalseAnswer = boolean | "not_stated";

export type TTrueFalseSentence = {
  id: string;
  text: string;
  /** Correct answer for the student */
  answer: TTrueFalseAnswer;
};

export type TTrueFalseData = {
  id?: number;
  sortIndex?: number;

  title?: string;
  titleColor?: string;
  subtitle?: string;
  description?: string;
  images?: Array<Record<string, string>>;
  allowNotStated?: boolean;

  sentences: TTrueFalseSentence[];
};

function isNotStatedLabel(raw: string): boolean {
  const s = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  if (!s) return false;
  if (s === "not stated" || s === "notstated" || s.includes("not stated")) {
    return true;
  }
  if (
    s.includes("неизвест") ||
    s.includes("не указано") ||
    s.includes("не сказано")
  ) {
    return true;
  }
  return false;
}

/** Recognized True/False/Not stated values. Null if unknown. */
export function tryNormalizeTrueFalseAnswer(
  value: unknown,
): TTrueFalseAnswer | null {
  if (value === true) return true;
  if (value === false) return false;
  if (typeof value === "string") {
    const s = value.trim().toLowerCase();
    if (!s) return null;
    if (s === "true" || s === "t" || s === "1") return true;
    if (s === "false" || s === "f" || s === "0") return false;
    if (isNotStatedLabel(value)) return "not_stated";
  }
  return null;
}

/** Invalid / unknown answers read as True. */
export function normalizeTrueFalseAnswer(value: unknown): TTrueFalseAnswer {
  return tryNormalizeTrueFalseAnswer(value) ?? true;
}

export function isTrueFalseAllowNotStated(flag: unknown): boolean {
  return flag === true;
}

export function isTrueFalseNotStated(value: unknown): boolean {
  return normalizeTrueFalseAnswer(value) === "not_stated";
}

export function trueFalseAnswersEqual(a: unknown, b: unknown): boolean {
  return normalizeTrueFalseAnswer(a) === normalizeTrueFalseAnswer(b);
}

/** Keep boolean True/False and recognized Not stated; drop unknown values. */
export function hydrateTrueFalseStudentValue(
  value: unknown,
): TTrueFalseAnswer | undefined {
  const mapped = tryNormalizeTrueFalseAnswer(value);
  return mapped == null ? undefined : mapped;
}

export function toStoredTrueFalseAnswer(
  value: unknown,
  allowNotStated: boolean,
): TTrueFalseAnswer {
  const normalized = normalizeTrueFalseAnswer(value);
  if (normalized === "not_stated") {
    return allowNotStated ? "not_stated" : true;
  }
  return normalized;
}

export function resetNotStatedAnswers(
  sentences: TTrueFalseSentence[],
): TTrueFalseSentence[] {
  return (sentences || []).map((s) =>
    isTrueFalseNotStated(s?.answer) ? { ...s, answer: true } : s,
  );
}

export function isTrueFalseSentenceValid(
  s: {
    text?: string;
    answer?: unknown;
  },
  allowNotStated?: boolean,
): boolean {
  if (!String(s?.text || "").trim()) return false;
  const answer = normalizeTrueFalseAnswer(s?.answer);
  if (answer === true || answer === false) return true;
  return isTrueFalseAllowNotStated(allowNotStated) && answer === "not_stated";
}
