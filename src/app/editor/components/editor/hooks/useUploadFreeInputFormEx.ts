import { checkResponse, fetchPostJson } from "@/api";
import {
  filterImagesToUpload,
  persistExerciseAttachments,
} from "@/app/editor/helpers";
import { useUploadImage } from "@/hooks/useUploadImage";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { useCallback, useState } from "react";

export const useUploadFreeInputFormEx = (
  lastSortIndex: number,
  currentSortIndexToShift?: number,
) => {
  const lessonId = useEditorLessonId();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdId, setCreatedId] = useState(0);
  const { uploadImages } = useUploadImage();
  const saveFreeInputFormEx = useCallback(
    async (data: any) => {
      setIsLoading(true);
      setCreatedId(0);
      const imagesToUpload =
        (data?.images || []).filter(filterImagesToUpload) || [];
      const savedAttachments = imagesToUpload.length
        ? await uploadImages(imagesToUpload.map((i) => ({ ...i })))
        : undefined;
      const exAttachments = persistExerciseAttachments(
        data?.images,
        savedAttachments,
      );

      const exData = {
        ...data,
        attachments: exAttachments,
      };

      try {
        delete exData.images;
        const createdExRes = await fetchPostJson({
          path: "/ex/create",
          isSecure: true,
          data: {
            lesson_id: lessonId,
            id: data.id,
            type: "free-input-form",
            data: JSON.stringify(exData),
            sortIndex:
              data.sortIndex === 0 ? 0 : data.sortIndex || lastSortIndex || 0,
            currentSortIndexToShift,
          },
        });
        const createdEx = await createdExRes.json();
        if (createdEx?.success) {
          setCreatedId(
            Number(createdEx.id || createdEx.data?.id || data.id || 0) || 0,
          );
          setSuccess(true);
        }
        checkResponse(createdEx);
      } catch (err) {
      } finally {
        setIsLoading(false);
      }
    },
    [currentSortIndexToShift, lastSortIndex, lessonId, uploadImages],
  );

  return { isLoading, saveFreeInputFormEx, success, createdId };
};
