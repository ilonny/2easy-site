"use client";

import { checkResponse } from "@/api";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { EditorContext } from "@/app/editor/context";
import { postExerciseCreate } from "@/app/editor/helpers/postExerciseCreate";
import { useCallback, useContext, useState } from "react";
import {
  isTrueFalseAllowNotStated,
  toStoredTrueFalseAnswer,
  TTrueFalseData,
} from "../TrueFalse/types";
import { useUploadImage } from "@/hooks/useUploadImage";
import {
  filterImagesToUpload,
  persistExerciseAttachments,
} from "@/app/editor/helpers";

export const useUploadTrueFalseEx = (
  lastSortIndex: number,
  currentSortIndexToShift?: number,
) => {
  const { boardLocalExerciseSave } = useContext(EditorContext);
  const lessonId = useEditorLessonId();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { uploadImages } = useUploadImage();

  const saveTrueFalseEx = useCallback(
    async (data: TTrueFalseData) => {
      setIsLoading(true);
      try {
        const imagesToUpload =
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ((data?.images as any[]) || []).filter(filterImagesToUpload) || [];

        const savedAttachments = imagesToUpload?.length
          ? await uploadImages(
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              imagesToUpload.map((i: any) => ({
                ...i,
              })),
            )
          : [];

        const persistedImages = persistExerciseAttachments(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          data?.images as any[],
          savedAttachments,
        ).filter((i) => !!i?.path);

        const createdEx = await postExerciseCreate(
          {
            lesson_id: lessonId,
            id: data.id,
            type: "TRUE_FALSE",
            data: JSON.stringify({
              title: data.title,
              titleColor: data.titleColor,
              subtitle: data.subtitle,
              description: data.description,
              images: persistedImages,
              allowNotStated: isTrueFalseAllowNotStated(data.allowNotStated),
              sentences: (data.sentences || []).map((s) => ({
                ...s,
                answer: toStoredTrueFalseAnswer(
                  s.answer,
                  isTrueFalseAllowNotStated(data.allowNotStated),
                ),
              })),
            }),
            sortIndex:
              data.sortIndex === 0 ? 0 : data.sortIndex || lastSortIndex || 0,
            currentSortIndexToShift,
          },
          boardLocalExerciseSave,
        );
if (createdEx?.success) {
          setSuccess(true);
        }
        checkResponse(createdEx);
      } finally {
        setIsLoading(false);
      }
    },
    [currentSortIndexToShift, lastSortIndex, lessonId, uploadImages, boardLocalExerciseSave],
  );

  return { isLoading, saveTrueFalseEx, success };
};
