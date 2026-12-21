import type {
  TMarathon,
  TMarathonAccessMode,
  TMarathonSettings,
} from "./types";

export const DEFAULT_MARATHON_SETTINGS: TMarathonSettings = {
  title: "",
  language: "en",
  direction: "",
  access_mode: "email_allowlist",
  progress_mode: "sequential",
  interval_days: 1,
  weekday: 1,
  delayed_start_at: "",
  teacher_review: false,
  sequential_unlock_on: "submit",
  show_stats: true,
  show_leaderboard: false,
  is_active: true,
};

export const isTrialSubscription = (subscription?: {
  subscribe_type_id?: number;
  hasPersonalSubscription?: boolean;
} | null) => Number(subscription?.subscribe_type_id) === 1;

export const canUseOpenLink = (subscription?: {
  subscribe_type_id?: number;
} | null) => !isTrialSubscription(subscription);

export const clampIntervalDays = (value: unknown) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(7, Math.max(1, Math.round(n)));
};

export const clampWeekday = (value: unknown) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(7, Math.max(1, Math.round(n)));
};

export const settingsFromMarathon = (
  marathon?: TMarathon | null,
): TMarathonSettings => ({
  ...DEFAULT_MARATHON_SETTINGS,
  title: marathon?.title || "",
  language: marathon?.language || DEFAULT_MARATHON_SETTINGS.language,
  direction: marathon?.direction || "",
  access_mode:
    marathon?.access_mode === "open_link" ? "open_link" : "email_allowlist",
  progress_mode: (marathon?.progress_mode ||
    DEFAULT_MARATHON_SETTINGS.progress_mode) as TMarathonSettings["progress_mode"],
  interval_days: clampIntervalDays(
    marathon?.interval_days ?? DEFAULT_MARATHON_SETTINGS.interval_days,
  ),
  weekday: clampWeekday(
    weekdayFromMarathon(marathon) ?? DEFAULT_MARATHON_SETTINGS.weekday,
  ),
  delayed_start_at: marathon?.delayed_start_at
    ? String(marathon.delayed_start_at).slice(0, 16)
    : "",
  teacher_review: Boolean(marathon?.teacher_review),
  sequential_unlock_on:
    marathon?.sequential_unlock_on === "approve" ? "approve" : "submit",
  show_stats: marathon?.show_stats !== false && marathon?.show_stats !== 0,
  show_leaderboard: Boolean(marathon?.show_leaderboard),
  is_active: marathon?.is_active !== false && marathon?.is_active !== 0,
});

export const patchMarathonSettings = (
  prev: TMarathonSettings,
  partial: Partial<TMarathonSettings>,
): TMarathonSettings => ({ ...prev, ...partial });

export const settingsPayload = (
  settings: TMarathonSettings,
  options?: { allowOpenLink?: boolean },
) => {
  const allowOpenLink = options?.allowOpenLink !== false;
  const access_mode: TMarathonAccessMode =
    settings.access_mode === "open_link" && allowOpenLink
      ? "open_link"
      : "email_allowlist";
  return {
    title: settings.title.trim(),
    language: settings.language.trim(),
    direction: settings.direction.trim(),
    access_mode,
    progress_mode: settings.progress_mode,
    interval_days:
      settings.progress_mode === "interval"
        ? clampIntervalDays(settings.interval_days)
        : undefined,
    weekday:
      settings.progress_mode === "weekday"
        ? clampWeekday(settings.weekday)
        : undefined,
    weekdays:
      settings.progress_mode === "weekday"
        ? [clampWeekday(settings.weekday)]
        : undefined,
    delayed_start_at: settings.delayed_start_at || null,
    teacher_review: Boolean(settings.teacher_review),
    sequential_unlock_on: settings.sequential_unlock_on,
    show_stats: Boolean(settings.show_stats),
    show_leaderboard: Boolean(settings.show_leaderboard),
    is_active: Boolean(settings.is_active),
  };
};

export const parseAllowlistEmails = (raw: string) => {
  const seen = new Set<string>();
  const emails: string[] = [];
  String(raw || "")
    .split(/[\s,;]+/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .forEach((email) => {
      if (!email.includes("@") || seen.has(email)) return;
      seen.add(email);
      emails.push(email);
    });
  return emails;
};

export const parseWeekdaysValue = (raw: unknown): number[] => {
  if (Array.isArray(raw)) {
    return raw
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 7);
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      return parseWeekdaysValue(JSON.parse(raw));
    } catch {
      return raw
        .split(",")
        .map((part) => Number(part.trim()))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 7);
    }
  }
  return [];
};

export const weekdayFromMarathon = (marathon?: TMarathon | null) => {
  const fromList = parseWeekdaysValue(marathon?.weekdays)[0];
  if (fromList) return fromList;
  if (marathon?.weekday != null) return clampWeekday(marathon.weekday);
  return undefined;
};

export const marathonCoverOf = (marathon?: TMarathon | null) =>
  String(marathon?.cover || marathon?.image_path || "").trim();

export const marathonHashOf = (marathon?: TMarathon | null) =>
  String(marathon?.hash || marathon?.public_hash || "").trim();

export const normalizeMarathon = (raw?: TMarathon | null): TMarathon | null => {
  if (!raw) return null;
  const cover = marathonCoverOf(raw);
  const weekdays = parseWeekdaysValue(raw.weekdays);
  return {
    ...raw,
    hash: marathonHashOf(raw) || raw.hash,
    cover: cover || raw.cover || null,
    image_path: cover || raw.image_path,
    weekdays: weekdays.length ? weekdays : raw.weekdays,
    weekday: weekdayFromMarathon({ ...raw, weekdays }) ?? raw.weekday,
  };
};

export const unwrapList = <T,>(data: unknown, keys: string[]): T[] => {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
};

export const unwrapMarathon = (data: unknown): TMarathon | null => {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  if (record.marathon && typeof record.marathon === "object") {
    return normalizeMarathon(record.marathon as TMarathon);
  }
  if (record.id || record.hash || record.public_hash || record.cover) {
    return normalizeMarathon(record as TMarathon);
  }
  return null;
};

export const lessonIdOf = (row: {
  id?: number;
  lesson_id?: number;
}) => Number(row.lesson_id || row.id || 0);

export const marathonLessonRowId = (row: {
  id?: number;
  marathon_lesson_id?: number;
}) => Number(row.marathon_lesson_id || row.id || 0);

export const LOCK_REASON_DEFAULTS: Record<string, string> = {
  delayed_start: "Откроется после старта марафона",
  sequential: "Сначала пройдите предыдущий урок",
  interval: "Откроется позже по расписанию",
  weekday: "Откроется в назначенный день недели",
  closed: "Учитель ещё не открыл урок",
  override_closed: "Учитель закрыл урок",
  inactive: "Доступ отключён",
  no_access: "Марафон временно недоступен",
};

export const lockReasonText = (reason?: string | null) => {
  const key = String(reason || "").trim();
  return LOCK_REASON_DEFAULTS[key] || "Закрыт";
};

export const lessonProgressLabel = (row: {
  completed?: boolean | number | null;
  approved?: boolean;
  submitted?: boolean;
  rejected?: boolean;
}) => {
  if (row.completed === true || Number(row.completed) === 1 || row.approved) {
    return { key: "marathons.progressDone", text: "Пройден" };
  }
  if (row.rejected) {
    return { key: "marathons.progressRejected", text: "Отклонено" };
  }
  if (row.submitted) {
    return { key: "marathons.progressSubmitted", text: "Отправлен" };
  }
  return { key: "marathons.progressOpen", text: "Доступен" };
};

export const isLessonLocked = (row: {
  locked?: boolean;
  allowed?: boolean;
  lock_reason?: string;
}) => {
  if (row.allowed === true) return false;
  if (row.locked === true) return true;
  if (row.allowed === false) return true;
  return Boolean(row.lock_reason);
};

export const accessOverrideOf = (row?: {
  access_override?: string | null;
} | null) => {
  const value = String(row?.access_override || "")
    .trim()
    .toLowerCase();
  if (value === "open") return "open" as const;
  if (value === "closed" || value === "close") return "closed" as const;
  return null;
};

export type TMarathonReviewStatus =
  | "idle"
  | "submitted"
  | "approved"
  | "rejected";

export const marathonReviewStatusOf = (row?: {
  submitted_at?: string | Date | null;
  approved_at?: string | Date | null;
  rejected_at?: string | Date | null;
  completed?: number | boolean | null;
} | null): TMarathonReviewStatus => {
  if (!row) return "idle";
  if (row.approved_at || row.completed === true || Number(row.completed) === 1) {
    return "approved";
  }
  if (row.rejected_at) return "rejected";
  if (row.submitted_at) return "submitted";
  return "idle";
};

export const progressRowOf = (
  rows: Array<{
    participant_id?: number;
    marathon_lesson_id?: number;
  }>,
  participantId: number,
  marathonLessonId: number,
) =>
  rows.find(
    (row) =>
      Number(row.participant_id) === Number(participantId) &&
      Number(row.marathon_lesson_id) === Number(marathonLessonId),
  ) || null;
