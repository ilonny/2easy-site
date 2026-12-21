import type { TMarathonLesson } from "./types";

const lessonIdOf = (row: { id?: number; lesson_id?: number }) =>
  Number(row.lesson_id || row.id || 0);

const marathonLessonRowId = (row: {
  id?: number;
  marathon_lesson_id?: number;
}) => Number(row.marathon_lesson_id || row.id || 0);

const unwrapList = <T,>(data: unknown, keys: string[]): T[] => {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
};

export type TMarathonPickerSource = "mine" | "2easy";

export type TMarathonPickerLesson = {
  id: number;
  title?: string;
  image_path?: string;
  source: TMarathonPickerSource;
};

export type TMarathonAddKind = "copy" | "original-attach" | "skipped" | "failed";

export type TMarathonAddClassification = {
  kind: TMarathonAddKind;
  attachedLessonId: number;
  marathonLessonId: number;
};

export type TMarathonAddResponse = {
  success?: boolean;
  status?: number;
  message?: string;
  copied?: boolean | number;
  added?: Array<{
    source_lesson_id?: number;
    lesson_id?: number;
    marathon_lesson_id?: number;
  }>;
  lessons?: TMarathonLesson[];
};

export const TWOEASY_ADD_UNAVAILABLE =
  "Этот урок 2easy сейчас нельзя добавить. Нужен сервер с копированием в марафон.";

export const ORIGINAL_ATTACH_WARNING =
  "Сервер добавил исходный урок, не копию. Правки каталога изменят марафон.";

export const marathonAddPayload = (sourceId: number) => ({
  source_lesson_ids: [sourceId],
  lesson_ids: [sourceId],
});

export const isMarathonCopyFlag = (value: unknown) =>
  value === true || value === 1 || value === "1";

export const isMarathonCopyRow = (row?: TMarathonLesson | null) =>
  isMarathonCopyFlag(row?.is_marathon_copy);

export const hasOriginalAttachRows = (lessons: TMarathonLesson[]) =>
  lessons.some((row) => !isMarathonCopyRow(row));

export const constructorLessonIdOf = (row?: TMarathonLesson | null) =>
  Number(row?.lesson_id || 0);

export const marathonConstructorReturnTo = (marathonId: number) =>
  `/marathons/${marathonId}`;

export const lessonSourceKind = (
  row?: TMarathonLesson | null,
): TMarathonPickerSource | null => {
  if (!row) return null;
  if (
    isMarathonCopyFlag(row.created_from_2easy) ||
    Number(row.created_from_2easy) === 1
  ) {
    return "2easy";
  }
  if (row.source_lesson_id != null && Number(row.source_lesson_id) > 0) {
    return "mine";
  }
  if (row.created_from_id != null && Number(row.created_from_id) > 0) {
    return "mine";
  }
  return null;
};

export const sourceAlreadyHasCopy = (
  lessons: TMarathonLesson[],
  sourceId: number,
) =>
  lessons.some((row) => {
    if (Number(row.source_lesson_id) === sourceId) return true;
    if (Number(row.created_from_id) === sourceId && isMarathonCopyRow(row)) {
      return true;
    }
    return false;
  });

export const sourceAlreadyOriginalAttached = (
  lessons: TMarathonLesson[],
  sourceId: number,
) =>
  lessons.some(
    (row) =>
      !isMarathonCopyRow(row) &&
      (Number(row.lesson_id) === sourceId ||
        Number(row.source_lesson_id) === sourceId),
  );

export const newRowsAfterAdd = (
  before: TMarathonLesson[],
  after: TMarathonLesson[],
) => {
  const seen = new Set(
    before.map((row) => marathonLessonRowId(row)).filter((id) => id > 0),
  );
  return after.filter((row) => {
    const rowId = marathonLessonRowId(row);
    return rowId > 0 && !seen.has(rowId);
  });
};

export const classifyMarathonAdd = ({
  sourceId,
  postData,
  lessonsBefore,
  lessonsAfter,
}: {
  sourceId: number;
  postData?: TMarathonAddResponse | null;
  lessonsBefore: TMarathonLesson[];
  lessonsAfter: TMarathonLesson[];
}): TMarathonAddClassification => {
  const added = Array.isArray(postData?.added) ? postData?.added || [] : [];
  const addedRow = added[0];
  const addedLessonId = Number(addedRow?.lesson_id || 0);
  const newRows = newRowsAfterAdd(lessonsBefore, lessonsAfter);
  const newRow = newRows[0];
  const newLessonId = Number(
    addedLessonId || constructorLessonIdOf(newRow) || lessonIdOf(newRow || {}),
  );
  const marathonLessonId = Number(
    addedRow?.marathon_lesson_id || marathonLessonRowId(newRow || {}) || 0,
  );

  const copyDetected =
    postData?.copied === true ||
    postData?.copied === 1 ||
    (addedLessonId > 0 && addedLessonId !== sourceId) ||
    isMarathonCopyRow(newRow) ||
    newRows.some((row) => isMarathonCopyRow(row));

  if (copyDetected && (newLessonId > 0 || added.length || newRows.length)) {
    return {
      kind: "copy",
      attachedLessonId: newLessonId || addedLessonId,
      marathonLessonId,
    };
  }

  if (newLessonId > 0 && newLessonId === sourceId) {
    return {
      kind: "original-attach",
      attachedLessonId: newLessonId,
      marathonLessonId,
    };
  }

  if (
    sourceAlreadyOriginalAttached(lessonsAfter, sourceId) ||
    sourceAlreadyOriginalAttached(lessonsBefore, sourceId)
  ) {
    const existing = lessonsAfter.find(
      (row) => Number(row.lesson_id) === sourceId || lessonIdOf(row) === sourceId,
    );
    return {
      kind: "skipped",
      attachedLessonId: sourceId,
      marathonLessonId: marathonLessonRowId(existing || {}),
    };
  }

  return { kind: "failed", attachedLessonId: 0, marathonLessonId: 0 };
};

export const marathonAddErrorMessage = ({
  is2easy,
  status,
  serverMessage,
}: {
  is2easy?: boolean;
  status?: number;
  serverMessage?: string;
}) => {
  const code = Number(status || 0);
  if (is2easy && (code === 403 || code === 404)) {
    return TWOEASY_ADD_UNAVAILABLE;
  }
  return String(serverMessage || "").trim() || "Не удалось добавить урок";
};

export const lessonsFromAddResponse = (data: unknown) =>
  unwrapList<TMarathonLesson>(data, ["lessons", "list", "data"]);

export const mineCatalogLessons = (items: unknown): TMarathonPickerLesson[] => {
  if (!Array.isArray(items)) return [];
  return items
    .map((raw) => raw as Record<string, unknown>)
    .filter((item) => {
      const type = String(item.type || "lesson");
      if (type && type !== "lesson") return false;
      if (isMarathonCopyFlag(item.is_marathon_copy)) return false;
      return Number(item.id) > 0;
    })
    .map((item) => ({
      id: Number(item.id),
      title: String(item.title || ""),
      image_path: String(item.image_path || ""),
      source: "mine" as const,
    }));
};

export const twoEasyCatalogLessons = (lessons: unknown): TMarathonPickerLesson[] => {
  if (!Array.isArray(lessons)) return [];
  return lessons
    .map((raw) => raw as Record<string, unknown>)
    .filter((item) => Number(item.id) > 0)
    .map((item) => ({
      id: Number(item.id),
      title: String(item.title || ""),
      image_path: String(item.image_path || ""),
      source: "2easy" as const,
    }));
};

export const filterPickerLessons = (
  lessons: TMarathonPickerLesson[],
  query: string,
) => {
  const q = query.trim().toLowerCase();
  if (!q) return lessons;
  return lessons.filter((lesson) =>
    String(lesson.title || "")
      .toLowerCase()
      .includes(q),
  );
};

export const reorderRowIds = (
  lessons: TMarathonLesson[],
  index: number,
  dir: -1 | 1,
) => {
  const ids = lessons
    .map((row) => marathonLessonRowId(row))
    .filter((id) => id > 0);
  const target = index + dir;
  if (index < 0 || index >= ids.length || target < 0 || target >= ids.length) {
    return ids;
  }
  const next = [...ids];
  const tmp = next[index];
  next[index] = next[target];
  next[target] = tmp;
  return next;
};

/** Replace-all save is unsafe after copies: copy ids are not source ids. */
export const wouldDeleteCopiesIfWantedSources = (
  attached: TMarathonLesson[],
  sourceIds: number[],
) => {
  const wanted = new Set(sourceIds);
  return attached.some((row) => {
    const lessonId = Number(row.lesson_id || 0);
    return lessonId > 0 && !wanted.has(lessonId);
  });
};
