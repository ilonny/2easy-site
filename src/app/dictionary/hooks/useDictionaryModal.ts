"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import i18n from "@/i18n/config";
import { DictionaryTab, TDictionarySource } from "../types";
import { groupByLanguagePair } from "../utils/groupByLanguagePair";
import { DICTIONARY_SEARCH_DEBOUNCE_MS } from "../constants";
import { useLanguages } from "./useLanguages";
import { useDictionary } from "./useDictionary";
import {
  dictionarySourceIdentity,
  dictionarySourceKey,
  isDictionarySourceReady,
  resolveDictionarySource,
} from "../utils/dictionaryTransport";

type TParams = {
  isOpen: boolean;
  studentId?: number;
  source?: TDictionarySource;
  initialLessonId?: number;
};

export const useDictionaryModal = ({
  isOpen,
  studentId,
  source: sourceInput,
  initialLessonId,
}: TParams) => {
  const dictionaryInput = sourceInput ?? studentId ?? 0;
  const { sourceKind, sourceStudentId, sourceHash } =
    dictionarySourceIdentity(dictionaryInput);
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
  const sourceReady = isDictionarySourceReady(source);

  const { items, isLoading, getDictionary, updateLearned, deleteWords } =
    useDictionary(source ?? 0);
  const { languages, getLanguages } = useLanguages();

  const [activeTab, setActiveTab] = useState<DictionaryTab>("unlearned");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [lessonFilterId, setLessonFilterId] = useState<number | undefined>(
    initialLessonId
  );
  const [actionsPopoverOpen, setActionsPopoverOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [newWordText, setNewWordText] = useState("");
  const [addWordModalOpen, setAddWordModalOpen] = useState(false);

  const hasLessonContext = !!initialLessonId;
  const isLessonFilterActive =
    hasLessonContext && lessonFilterId === initialLessonId;

  const getLanguageName = useCallback(
    (code: string) => {
      const language = languages.find((item) => item.code === code);
      return language?.nativeName || language?.name || code;
    },
    [languages]
  );

  const fetchList = useCallback(() => {
    if (!sourceReady) {
      return Promise.resolve();
    }

    const isTraining = activeTab === "training";

    return getDictionary({
      search: isTraining ? undefined : debouncedSearch.trim() || undefined,
      isLearned: activeTab === "learned",
      lessonId: isTraining ? undefined : lessonFilterId,
    });
  }, [
    activeTab,
    debouncedSearch,
    getDictionary,
    lessonFilterId,
    sourceReady,
  ]);

  useEffect(() => {
    if (!isOpen) {
      setActiveTab("unlearned");
      setSearchInput("");
      setDebouncedSearch("");
      setSelectedIds([]);
      setNewWordText("");
      setAddWordModalOpen(false);
      setLessonFilterId(undefined);
      return;
    }

    setLessonFilterId(initialLessonId);
    getLanguages();
  }, [getLanguages, initialLessonId, isOpen]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, DICTIONARY_SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  useEffect(() => {
    if (!isOpen || !sourceReady) {
      return;
    }

    fetchList();
    setSelectedIds([]);
  }, [
    isOpen,
    sourceKey,
    sourceReady,
    activeTab,
    lessonFilterId,
    debouncedSearch,
    fetchList,
  ]);

  const groupedItems = useMemo(
    () => groupByLanguagePair(items, getLanguageName),
    [getLanguageName, items]
  );

  const allSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));

  const toggleSelectAll = useCallback(() => {
    setSelectedIds(allSelected ? [] : items.map((item) => item.id));
  }, [allSelected, items]);

  const toggleItem = useCallback((id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  }, []);

  const handleMarkLearned = useCallback(
    async (isLearned: boolean) => {
      if (!selectedIds.length) {
        return;
      }

      const success = await updateLearned(selectedIds, isLearned);
      setActionsPopoverOpen(false);

      if (success) {
        setSelectedIds([]);
        toast(
          i18n.t(
            isLearned
              ? "dictionary.markedAsLearned"
              : "dictionary.markedAsUnlearned"
          ),
          { type: "success" }
        );
        await fetchList();
      }
    },
    [fetchList, selectedIds, updateLearned]
  );

  const handleDelete = useCallback(async () => {
    if (!selectedIds.length) {
      return;
    }

    const success = await deleteWords(selectedIds);

    if (success) {
      setSelectedIds([]);
      toast(i18n.t("dictionary.wordsDeleted"), { type: "success" });
      await fetchList();
    }
  }, [deleteWords, fetchList, selectedIds]);

  const openAddWordModal = useCallback(() => {
    if (!newWordText.trim()) {
      return;
    }

    setAddWordModalOpen(true);
  }, [newWordText]);

  const handleWordAdded = useCallback(async () => {
    setNewWordText("");
    await fetchList();
  }, [fetchList]);

  const setLessonWordFilterMode = useCallback(
    (mode: "all" | "lesson") => {
      setLessonFilterId(mode === "lesson" ? initialLessonId : undefined);
    },
    [initialLessonId]
  );

  const createWordLessonId = hasLessonContext ? initialLessonId : lessonFilterId;

  return {
    items,
    isLoading,
    source,
    sourceKey,
    activeTab,
    setActiveTab,
    searchInput,
    setSearchInput,
    selectedIds,
    setSelectedIds,
    lessonFilterId,
    actionsPopoverOpen,
    setActionsPopoverOpen,
    deleteConfirmOpen,
    setDeleteConfirmOpen,
    newWordText,
    setNewWordText,
    addWordModalOpen,
    setAddWordModalOpen,
    hasLessonContext,
    isLessonFilterActive,
    groupedItems,
    allSelected,
    toggleSelectAll,
    toggleItem,
    handleMarkLearned,
    handleDelete,
    openAddWordModal,
    handleWordAdded,
    setLessonWordFilterMode,
    createWordLessonId,
  };
};
