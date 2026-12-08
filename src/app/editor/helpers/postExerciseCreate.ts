import { checkResponse, fetchPostJson } from "@/api";
import type { TBoardLocalExerciseSave } from "@/app/editor/context";

type TCreateBody = {
  lesson_id?: string | number | null;
  id?: number;
  type: string;
  data: string;
  sortIndex?: number;
  currentSortIndexToShift?: number;
  [key: string]: unknown;
};

/**
 * Create/update an exercise. When boardLocalSave is set (editing a board clone
 * of a foreign/2easy exercise), persist locally instead of mutating the source.
 */
export const postExerciseCreate = async (
  body: TCreateBody,
  boardLocalSave?: TBoardLocalExerciseSave | null,
) => {
  if (boardLocalSave) {
    let parsed: Record<string, unknown> = {};
    try {
      parsed =
        typeof body.data === "string"
          ? (JSON.parse(body.data || "{}") as Record<string, unknown>)
          : ((body.data as Record<string, unknown>) || {});
    } catch {
      parsed = {};
    }
    const result = await boardLocalSave({
      type: String(body.type || ""),
      data: parsed,
      id: body.id ? Number(body.id) : undefined,
    });
    return {
      success: true,
      id: Number(result?.id || body.id || 0) || 0,
    };
  }

  const createdExRes = await fetchPostJson({
    path: "/ex/create",
    isSecure: true,
    data: body,
  });
  const createdEx = await createdExRes.json();
  checkResponse(createdEx);
  return createdEx;
};
