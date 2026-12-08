import { checkResponse } from "@/api";
import {
  filterImagesToUpload,
  persistExerciseAttachments,
} from "@/app/editor/helpers";
import { useUploadImage } from "@/hooks/useUploadImage";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { EditorContext } from "@/app/editor/context";
import { postExerciseCreate } from "@/app/editor/helpers/postExerciseCreate";
import { useCallback, useContext, useState } from "react";
import { toast } from "react-toastify";
import i18n from "@/i18n/config";

export const useUploadMatchWordImage = (
  lastSortIndex: number,
  currentSortIndexToShift?: number,
) => {
  const { boardLocalExerciseSave } = useContext(EditorContext);
  const lessonId = useEditorLessonId();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { uploadImages } = useUploadImage();
  const saveMatchWordImageEx = useCallback(
    async (data: any) => {
      setIsLoading(true);

      const imagesToUpload =
        (!!data?.images?.length &&
          data?.images?.filter(filterImagesToUpload)) ||
        [];

      const savedAttachments = imagesToUpload?.length
        ? await uploadImages(imagesToUpload.map((i) => ({ ...i })))
        : undefined;

      const exAttachments = persistExerciseAttachments(
        data?.images,
        savedAttachments,
      );

      const expectedCount = (data?.images || []).length;
      if (
        expectedCount > 0 &&
        exAttachments.length < expectedCount
      ) {
        toast.error(
          i18n.t("editor.imagesUploadPartialFail", {
            saved: exAttachments.length,
            total: expectedCount,
          })
        );
      }

      const exData = {
        ...data,
        attachments: exAttachments,
      };
      try {
        delete exData.images;
        const createdEx = await postExerciseCreate(
          {
            lesson_id: lessonId,
            id: data.id,
            type: "match-word-image",
            data: JSON.stringify(exData),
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
      } catch (err) {
      } finally {
        setIsLoading(false);
      }
    },
    [currentSortIndexToShift, lastSortIndex, lessonId, uploadImages, boardLocalExerciseSave],
  );

  return { isLoading, saveMatchWordImageEx, success };
};
