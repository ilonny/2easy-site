"use client";

import {
  fetchDelete,
  fetchGet,
  fetchPatch,
  fetchPostJson,
} from "@/api";
import { useCallback, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  TCreateWordPayload,
  TDictionarySourceInput,
  TLessonBulkCreateWordsResult,
  TTranslateResult,
  TDictionaryItem,
  TDictionaryListParams,
} from "../types";
import { parseApiErrorMessage } from "../utils/apiError";
import { buildDictionaryQueryString } from "../utils/buildDictionaryQuery";
import {
  dictionaryCreatePath,
  dictionaryDeletePath,
  dictionaryLearnedPath,
  dictionaryListPath,
  dictionarySourceIdentity,
  dictionarySourceKey,
  isDictionarySourceReady,
  resolveDictionarySource,
} from "../utils/dictionaryTransport";

export const createWordsForLesson = async (
  lessonId: number,
  data: Pick<
    TCreateWordPayload,
    "sourceWord" | "translatedWord" | "sourceLanguageCode" | "targetLanguageCode"
  >,
  studentIds?: number[]
): Promise<TLessonBulkCreateWordsResult | null> => {
  if (!lessonId) {
    return null;
  }

  const res = await fetchPostJson({
    path: `/lessons/${lessonId}/dictionary/words`,
    isSecure: true,
    data: {
      ...data,
      ...(studentIds?.length ? { studentIds } : {}),
    },
  });

  if (!res?.ok) {
    toast(await parseApiErrorMessage(res), { type: "error" });
    return null;
  }

  return res.json() as Promise<TLessonBulkCreateWordsResult>;
};

export const useDictionary = (studentIdOrSource: TDictionarySourceInput = 0) => {
  const { sourceKind, sourceStudentId, sourceHash } =
    dictionarySourceIdentity(studentIdOrSource);

  const source = useMemo(
    () =>
      resolveDictionarySource(
        sourceKind === "marathon"
          ? { kind: "marathon", hash: sourceHash }
          : sourceStudentId,
      ),
    [sourceHash, sourceKind, sourceStudentId],
  );
  const sourceKey = dictionarySourceKey(source);

  const [items, setItems] = useState<TDictionaryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const getDictionary = useCallback(
    async (params: TDictionaryListParams = {}) => {
      if (!isDictionarySourceReady(source) || !source) {
        setItems([]);
        return [];
      }

      setIsLoading(true);
      try {
        const queryString = buildDictionaryQueryString(params);
        const res = await fetchGet({
          path: `${dictionaryListPath(source)}${queryString ? `?${queryString}` : ""}`,
          isSecure: true,
        });

        if (!res?.ok) {
          toast(await parseApiErrorMessage(res), { type: "error" });
          setItems([]);
          return [];
        }

        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setItems(list);
        return list;
      } finally {
        setIsLoading(false);
      }
    },
    [source]
  );

  const translateWord = useCallback(
    async (
      text: string,
      sourceLanguageCode?: string,
      targetLanguageCode?: string
    ) => {
      const res = await fetchPostJson({
        path: "/translate",
        isSecure: true,
        data: {
          text,
          ...(sourceLanguageCode ? { sourceLanguageCode } : {}),
          ...(targetLanguageCode ? { targetLanguageCode } : {}),
        },
      });

      if (!res?.ok) {
        toast(await parseApiErrorMessage(res), { type: "error" });
        return null;
      }

      return res.json() as Promise<TTranslateResult>;
    },
    []
  );

  const createWord = useCallback(
    async (data: TCreateWordPayload) => {
      if (!isDictionarySourceReady(source) || !source) {
        return null;
      }

      const res = await fetchPostJson({
        path: dictionaryCreatePath(source),
        isSecure: true,
        data,
      });

      if (!res?.ok) {
        toast(await parseApiErrorMessage(res), { type: "error" });
        return null;
      }

      return res.json() as Promise<TDictionaryItem>;
    },
    [source]
  );

  const updateLearned = useCallback(
    async (ids: number[], isLearned: boolean) => {
      if (!isDictionarySourceReady(source) || !source) {
        return false;
      }

      const res = await fetchPatch({
        path: dictionaryLearnedPath(source),
        isSecure: true,
        data: { ids, isLearned },
      });

      if (!res?.ok) {
        toast(await parseApiErrorMessage(res), { type: "error" });
        return false;
      }

      return true;
    },
    [source]
  );

  const deleteWords = useCallback(
    async (ids: number[]) => {
      if (!isDictionarySourceReady(source) || !source) {
        return false;
      }

      const res = await fetchDelete({
        path: dictionaryDeletePath(source),
        isSecure: true,
        data: { ids },
      });

      if (!res?.ok) {
        toast(await parseApiErrorMessage(res), { type: "error" });
        return false;
      }

      return true;
    },
    [source]
  );

  return {
    items,
    isLoading,
    source,
    sourceKey,
    getDictionary,
    translateWord,
    createWord,
    updateLearned,
    deleteWords,
  };
};
