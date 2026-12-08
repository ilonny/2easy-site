import { TNoteData } from "./../Note/types";
import { checkResponse } from "@/api";
import { EditorContext } from "@/app/editor/context";
import { postExerciseCreate } from "@/app/editor/helpers/postExerciseCreate";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { useCallback, useContext, useState } from "react";

export const useUploadNoteEx = (
  lastSortIndex?: number,
  currentSortIndexToShift?: number,
) => {
  const { boardLocalExerciseSave } = useContext(EditorContext);
  const lessonId = useEditorLessonId();
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const saveNoteEx = useCallback(
    async (data: TNoteData) => {
      setIsLoading(true);

      const exData = {
        ...data,
      };

      try {
        const noteId = Number((data as { id?: number }).id || 0) || undefined;
        const body: Record<string, unknown> = {
          lesson_id: lessonId,
          id: noteId,
          type: "note",
          data: JSON.stringify(exData),
          currentSortIndexToShift,
        };
        if (
          (data.sortIndex !== undefined && data.sortIndex !== null) ||
          lastSortIndex
        ) {
          body.sortIndex = data.sortIndex || lastSortIndex;
        }

        const createdEx = await postExerciseCreate(
          body as {
            lesson_id?: string | number | null;
            id?: number;
            type: string;
            data: string;
            sortIndex?: number;
            currentSortIndexToShift?: number;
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
    [
      lastSortIndex,
      lessonId,
      currentSortIndexToShift,
      boardLocalExerciseSave,
    ],
  );

  return { isLoading, saveNoteEx, success };
};
