import { checkResponse, fetchPostJson } from "@/api";
import type { TBoardExItem } from "@/app/board/hooks/useBoardExerciseCatalog";
import { titleFromEx } from "@/app/board/hooks/useBoardExerciseCatalog";

/** Copy an exercise onto `targetLessonId` so board students can load it. */
export const copyExerciseToLesson = async (
  source: Pick<TBoardExItem, "id" | "type" | "data" | "title" | "lesson_id">,
  targetLessonId: number,
  sortCursor = 0,
): Promise<TBoardExItem | null> => {
  const sourceId = Number(source.id || 0);
  const lessonId = Number(targetLessonId || 0);
  if (!sourceId || !lessonId) return null;

  const res = await fetchPostJson({
    path: "/ex/copy",
    isSecure: true,
    data: {
      lesson_id: lessonId,
      id: sourceId,
      currentSortIndexToShift: sortCursor,
    },
  });
  const data = await res?.json();
  checkResponse(data);
  const newId = Number(
    data?.id ?? data?.dataValues?.id ?? data?.data?.id ?? 0,
  );
  if (!newId) return null;

  let copiedData = source.data || {};
  if (data?.data) {
    try {
      copiedData =
        typeof data.data === "string"
          ? JSON.parse(data.data || "{}")
          : data.data;
    } catch {
      copiedData = source.data || {};
    }
  }

  const item: TBoardExItem = {
    id: newId,
    type: String(data?.type || source.type || ""),
    lesson_id: lessonId,
    data: copiedData,
    sortIndex: data?.sortIndex,
    is_visible: data?.is_visible,
  };
  return { ...item, title: titleFromEx({ ...item, title: source.title }) };
};
