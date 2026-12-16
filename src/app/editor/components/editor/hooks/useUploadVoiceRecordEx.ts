import { checkResponse } from "@/api";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { EditorContext } from "@/app/editor/context";
import { postExerciseCreate } from "@/app/editor/helpers/postExerciseCreate";
import {
  filterImagesToUpload,
  persistExerciseAttachments,
} from "@/app/editor/helpers";
import { useUploadImage } from "@/hooks/useUploadImage";
import { useCallback, useContext, useState } from "react";
import {
  TVoiceRecordData,
  VOICE_RECORD_EX_TYPE,
} from "../VoiceRecord/types";

export const useUploadVoiceRecordEx = (
  lastSortIndex: number,
  currentSortIndexToShift?: number,
) => {
  const { boardLocalExerciseSave } = useContext(EditorContext);
  const lessonId = useEditorLessonId();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdId, setCreatedId] = useState(0);
  const { uploadImages } = useUploadImage();

  const saveVoiceRecordEx = useCallback(
    async (data: TVoiceRecordData) => {
      setIsLoading(true);
      setCreatedId(0);

      const imagesToUpload =
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ((data?.images as any[]) || []).filter(filterImagesToUpload) || [];
      const savedAttachments = imagesToUpload.length
        ? await uploadImages(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            imagesToUpload.map((i: any) => ({ ...i })),
          )
        : undefined;
      const exAttachments = persistExerciseAttachments(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data?.images as any[],
        savedAttachments,
      );

      const exData = {
        title: data.title,
        titleColor: data.titleColor,
        subtitle: data.subtitle,
        description: data.description,
        attachments: exAttachments,
        prompts: (data.prompts || []).map((p) => ({
          id: p.id,
          text: p.text || "",
        })),
      };

      try {
        const createdEx = await postExerciseCreate(
          {
            lesson_id: Array.isArray(lessonId) ? lessonId[0] : lessonId,
            id: data.id,
            type: VOICE_RECORD_EX_TYPE,
            data: JSON.stringify(exData),
            sortIndex:
              data.sortIndex === 0 ? 0 : data.sortIndex || lastSortIndex || 0,
            currentSortIndexToShift,
          },
          boardLocalExerciseSave,
        );
        if (createdEx?.success) {
          setCreatedId(
            Number(createdEx.id || createdEx.data?.id || data.id || 0) || 0,
          );
          setSuccess(true);
        }
        checkResponse(createdEx);
      } catch {
        // keep UI state; toast via checkResponse when available
      } finally {
        setIsLoading(false);
      }
    },
    [
      boardLocalExerciseSave,
      currentSortIndexToShift,
      lastSortIndex,
      lessonId,
      uploadImages,
    ],
  );

  return { isLoading, saveVoiceRecordEx, success, createdId };
};
