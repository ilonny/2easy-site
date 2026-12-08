"use client";

import { checkResponse } from "@/api";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { EditorContext } from "@/app/editor/context";
import { postExerciseCreate } from "@/app/editor/helpers/postExerciseCreate";
import { useCallback, useContext, useState } from "react";
import { TFillGapsNewData } from "../FillGapsNew/types";
import { useUploadImage } from "@/hooks/useUploadImage";
import {
  filterImagesToUpload,
  persistExerciseAttachments,
} from "@/app/editor/helpers";

export const useUploadFillGapsNewEx = (
  lastSortIndex: number,
  currentSortIndexToShift?: number,
) => {
  const { boardLocalExerciseSave } = useContext(EditorContext);
  const lessonId = useEditorLessonId();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { uploadImages } = useUploadImage();

  const saveFillGapsNewEx = useCallback(
    async (data: TFillGapsNewData) => {
      setIsLoading(true);
      try {
        const imagesToUpload =
          // `images` is used with react-images-uploading, so items may include `{file, dataURL}`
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
          data?.images as any[],
          savedAttachments,
        ).filter((i) => !!i?.path);

        const createdEx = await postExerciseCreate(
          {
            lesson_id: lessonId,
            id: data.id,
            type: "FILL_GAPS_NEW",
            data: JSON.stringify({
              title: data.title,
              titleColor: data.titleColor,
              subtitle: data.subtitle,
              description: data.description,
              images: persistedImages,
              mode: data.mode,
              content: data.content,
              gaps: data.gaps,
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

  return { isLoading, saveFillGapsNewEx, success };
};

