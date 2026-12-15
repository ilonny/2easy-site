"use client";

import { fetchGet } from "@/api";
import { useExList } from "@/app/editor/hooks/useExList";
import {
  catalogFetchParams,
  useCatalogWorkspace,
} from "@/app/school/lib/catalogWorkspace";
import { useCallback, useEffect, useMemo, useState } from "react";

export type TBoardExItem = {
  id: number;
  type: string;
  lesson_id?: number;
  data: Record<string, unknown>;
  sortIndex?: number;
  is_visible?: unknown;
  title?: string;
};

const EX_TYPE_LABELS: Record<string, string> = {
  "free-input-form": "Поле для ответа",
  "voice-record": "Запись аудио",
  "text-default": "Текст",
  "text-sticker": "Стикер",
  "text-checklist": "Чеклист",
  "text-2-col": "Текст в 2 колонки",
  note: "Заметка",
  image: "Изображение",
  video: "Видео",
  audio: "Аудио",
  test: "Тест",
  "match-word-image": "Мэтч",
  "match-word-word": "Мэтч",
  "match-word-column": "Мэтч",
  FILL_GAPS_NEW: "Пропуски",
  "fill-gaps-input": "Пропуски",
  "fill-gaps-select": "Пропуски",
  "fill-gaps-drag": "Пропуски",
  "true-false": "True / False",
  "unscramble-words": "Unscramble",
  tables: "Таблицы",
  "mini-game": "Мини-игра",
};

export const typeLabelFromEx = (type?: string) => {
  const key = String(type || "");
  return EX_TYPE_LABELS[key] || key || "Задание";
};

export const titleFromEx = (ex: {
  type?: string;
  title?: string;
  data?: Record<string, unknown>;
}) => {
  const data = ex.data || {};
  const candidates = [
    data.subtitle,
    data.description,
    data.title,
    data.name,
    ex.title,
  ];
  for (const value of candidates) {
    if (typeof value === "string" && value.trim()) {
      const trimmed = value.trim();
      // Ignore raw type keys mistakenly stored as title.
      if (trimmed === ex.type) continue;
      return trimmed;
    }
  }
  const type = String(ex.type || "");
  return EX_TYPE_LABELS[type] || type || "Задание";
};

const parseExRow = (row: any, fallbackLessonId?: number): TBoardExItem | null => {
  const id = Number(row?.id || 0);
  if (!id) return null;
  let data: Record<string, unknown> = {};
  try {
    data =
      typeof row.data === "string"
        ? JSON.parse(row.data || "{}")
        : row.data || {};
  } catch {
    data = {};
  }
  const item: TBoardExItem = {
    id,
    type: String(row.type || ""),
    lesson_id: Number(row.lesson_id || fallbackLessonId || 0) || undefined,
    data,
    sortIndex: row.sortIndex,
    is_visible: row.is_visible,
  };
  return { ...item, title: titleFromEx(item) };
};

/** Primary lesson via useExList (full mappers); extra lessons via /ex/list JSON. */
export const useBoardExerciseCatalog = (
  lessonIds: number[],
  preferredLessonId = 0,
) => {
  const uniqueLessonIds = useMemo(
    () =>
      Array.from(new Set(lessonIds.map(Number).filter((id) => id > 0))).sort(
        (a, b) => a - b,
      ),
    [lessonIds],
  );
  const preferred = Number(preferredLessonId || 0);
  const primaryLessonId =
    (preferred > 0 && uniqueLessonIds.includes(preferred)
      ? preferred
      : uniqueLessonIds[0]) || 0;
  const { getExList, exList, exListIsLoading } = useExList(
    primaryLessonId || undefined,
  );
  const workspace = useCatalogWorkspace();
  const workspaceFetch = useMemo(
    () => catalogFetchParams(workspace),
    [workspace.workspaceScope, workspace.schoolId, workspace.teacherUserId],
  );
  const [extraById, setExtraById] = useState<Record<number, TBoardExItem>>({});

  useEffect(() => {
    if (!primaryLessonId) return;
    void getExList(primaryLessonId);
  }, [getExList, primaryLessonId]);

  useEffect(() => {
    const extras = uniqueLessonIds.filter((id) => id !== primaryLessonId);
    let cancelled = false;
    void (async () => {
      const fetched: Record<number, TBoardExItem> = {};
      for (const lessonId of extras) {
        try {
          const params = new URLSearchParams();
          params.set("lesson_id", String(lessonId));
          const listRes = await fetchGet({
            path: `/ex/list?${params.toString()}`,
            isSecure: true,
            ...workspaceFetch,
          });
          const list = await listRes?.json();
          if (cancelled || !Array.isArray(list)) continue;
          for (const row of list) {
            const item = parseExRow(row, lessonId);
            if (item) fetched[item.id] = item;
          }
        } catch {
          /* ignore */
        }
      }
      if (cancelled) return;
      setExtraById((prev) => {
        const next: Record<number, TBoardExItem> = {};
        // Keep prior extras that still belong to active scene lessons.
        for (const [key, item] of Object.entries(prev)) {
          const lessonId = Number(item.lesson_id || 0);
          if (
            lessonId &&
            lessonId !== primaryLessonId &&
            uniqueLessonIds.includes(lessonId)
          ) {
            next[Number(key)] = item;
          }
        }
        Object.assign(next, fetched);
        return next;
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [primaryLessonId, uniqueLessonIds, workspaceFetch]);

  const primaryList = useMemo(
    () =>
      (exList as TBoardExItem[]).map((ex) => ({
        ...ex,
        lesson_id: ex.lesson_id || primaryLessonId,
        title: titleFromEx(ex),
      })),
    [exList, primaryLessonId],
  );

  const byId = useMemo(() => {
    const map: Record<number, TBoardExItem> = { ...extraById };
    for (const ex of primaryList) {
      map[Number(ex.id)] = ex;
    }
    return map;
  }, [extraById, primaryList]);

  const listForLesson = useCallback(
    (lessonId: number) => {
      if (Number(lessonId) === primaryLessonId) {
        return primaryList;
      }
      return Object.values(byId)
        .filter((ex) => Number(ex.lesson_id) === Number(lessonId))
        .sort((a, b) => Number(a.sortIndex || 0) - Number(b.sortIndex || 0));
    },
    [byId, primaryLessonId, primaryList],
  );

  const fetchLessonList = useCallback(
    async (lessonId: number) => {
      if (!lessonId) return [] as TBoardExItem[];
      if (lessonId === primaryLessonId) {
        // Refresh mapped primary catalog AND return a parseable snapshot for
        // callers that need the new row immediately (create → place).
        await getExList(lessonId);
      }
      const params = new URLSearchParams();
      params.set("lesson_id", String(lessonId));
      const listRes = await fetchGet({
        path: `/ex/list?${params.toString()}`,
        isSecure: true,
        ...workspaceFetch,
      });
      const list = await listRes?.json();
      if (!Array.isArray(list)) return [] as TBoardExItem[];
      const items = list
        .map((row) => parseExRow(row, lessonId))
        .filter(Boolean) as TBoardExItem[];
      if (lessonId !== primaryLessonId) {
        setExtraById((prev) => {
          const next = { ...prev };
          for (const item of items) next[item.id] = item;
          return next;
        });
      }
      return items;
    },
    [getExList, primaryLessonId, workspaceFetch],
  );

  /** Never clobber the primary lesson list with another lesson's /ex/list. */
  const refreshLesson = useCallback(
    async (lessonId?: number) => {
      const id = Number(lessonId || primaryLessonId || 0);
      if (!id) return;
      if (id === primaryLessonId) {
        await getExList(id);
        return;
      }
      await fetchLessonList(id);
    },
    [fetchLessonList, getExList, primaryLessonId],
  );

  return {
    byId,
    loading: exListIsLoading,
    primaryLessonId,
    primaryList,
    listForLesson,
    refreshLesson,
    fetchLessonList,
  };
};
