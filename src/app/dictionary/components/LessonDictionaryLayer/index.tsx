"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useState,
} from "react";
import { DictionaryModal } from "../DictionaryModal";
import { AddWordModal } from "../AddWordModal";
import { TDictionarySource } from "../../types";
import {
  isMarathonDictionarySource,
  resolveDictionarySource,
} from "../../utils/dictionaryTransport";

export type LessonDictionaryHandle = {
  openDictionary: (studentId?: number) => void;
  openAddWord: (word: string, studentId?: number) => void;
  openAddWordForLesson: (word: string) => void;
};

type TProps = {
  lessonId?: number;
  lessonStudentIds?: number[];
  defaultAddWordStudentId?: number;
  source?: TDictionarySource;
};

export const LessonDictionaryLayer = forwardRef<LessonDictionaryHandle, TProps>(
  (
    { lessonId, lessonStudentIds, defaultAddWordStudentId, source: sourceProp },
    ref,
  ) => {
    const layerSource = resolveDictionarySource(sourceProp);
    const isMarathon = isMarathonDictionarySource(layerSource);

    const [dictionaryModalOpen, setDictionaryModalOpen] = useState(false);
    const [dictionaryStudentId, setDictionaryStudentId] = useState(0);
    const [addWordModalOpen, setAddWordModalOpen] = useState(false);
    const [addWordTargetStudentId, setAddWordTargetStudentId] = useState(0);
    const [addWordBulkLessonId, setAddWordBulkLessonId] = useState(0);
    const [selectedWord, setSelectedWord] = useState("");

    const openDictionary = useCallback(
      (studentId?: number) => {
        if (isMarathon) {
          setDictionaryModalOpen(true);
          return;
        }

        setDictionaryStudentId(studentId ?? 0);
        setDictionaryModalOpen(true);
      },
      [isMarathon],
    );

    const openAddWord = useCallback(
      (word: string, studentId?: number) => {
        if (isMarathon) {
          setAddWordBulkLessonId(0);
          setAddWordTargetStudentId(0);
          setSelectedWord(word);
          setAddWordModalOpen(true);
          return;
        }

        const targetStudentId = studentId ?? defaultAddWordStudentId ?? 0;

        if (!targetStudentId) {
          return;
        }

        setAddWordBulkLessonId(0);
        setAddWordTargetStudentId(targetStudentId);
        setSelectedWord(word);
        setAddWordModalOpen(true);
      },
      [defaultAddWordStudentId, isMarathon]
    );

    const openAddWordForLesson = useCallback(
      (word: string) => {
        if (isMarathon) {
          openAddWord(word);
          return;
        }

        if (!lessonId) {
          return;
        }

        setAddWordTargetStudentId(0);
        setAddWordBulkLessonId(lessonId);
        setSelectedWord(word);
        setAddWordModalOpen(true);
      },
      [isMarathon, lessonId, openAddWord]
    );

    const closeAddWordModal = useCallback((isVisible: boolean) => {
      setAddWordModalOpen(isVisible);

      if (!isVisible) {
        setAddWordTargetStudentId(0);
        setAddWordBulkLessonId(0);
        setSelectedWord("");
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        openDictionary,
        openAddWord,
        openAddWordForLesson,
      }),
      [openAddWord, openAddWordForLesson, openDictionary]
    );

    const isAddWordModalMounted = isMarathon
      ? addWordModalOpen
      : addWordTargetStudentId > 0 || addWordBulkLessonId > 0;
    const canShowDictionary = isMarathon || !!dictionaryStudentId;
    const dictionarySource = isMarathon
      ? layerSource
      : dictionaryStudentId
        ? ({ kind: "crm", studentId: dictionaryStudentId } as const)
        : undefined;

    return (
      <>
        {canShowDictionary && (
          <DictionaryModal
            isOpen={dictionaryModalOpen}
            onClose={() => setDictionaryModalOpen(false)}
            studentId={isMarathon ? undefined : dictionaryStudentId}
            source={dictionarySource}
            initialLessonId={lessonId}
          />
        )}
        {isAddWordModalMounted && (
          <AddWordModal
            isVisible={addWordModalOpen}
            setIsVisible={closeAddWordModal}
            studentId={
              isMarathon ? undefined : addWordTargetStudentId || undefined
            }
            source={isMarathon ? layerSource ?? undefined : undefined}
            bulkLessonId={
              isMarathon ? undefined : addWordBulkLessonId || undefined
            }
            bulkLessonStudentIds={isMarathon ? undefined : lessonStudentIds}
            sourceWord={selectedWord}
            lessonId={lessonId}
          />
        )}
      </>
    );
  }
);

LessonDictionaryLayer.displayName = "LessonDictionaryLayer";
