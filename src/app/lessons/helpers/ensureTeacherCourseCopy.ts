import { checkResponse, fetchGet, fetchPostJson } from "@/api";
import {
  catalogFetchParams,
  withCatalogQuery,
  type CatalogWorkspaceValue,
} from "@/app/school/lib/catalogWorkspace";

/** Catalog 2easy courses are owned by user_id = 1. */
export const is2easyCatalogCourse = (course?: {
  user_id?: number;
  created_from_2easy?: number | boolean | null;
} | null) =>
  Boolean(
    course &&
      (Number(course.user_id) === 1 || Boolean(course.created_from_2easy)),
  );

/** True when the teacher must copy before attaching (not their own course). */
export const needsCourseCopy = (
  course: { user_id?: number } | null | undefined,
  teacherUserId: number | null | undefined,
) => {
  const tid = Number(teacherUserId || 0);
  const ownerId = Number(course?.user_id || 0);
  if (!tid || !ownerId) return false;
  return ownerId !== tid;
};

/**
 * For catalog / foreign courses, reuse an existing teacher copy or create one.
 * Returns the course id that should be attached to the student.
 */
export const ensureTeacherCourseCopy = async (
  sourceCourseId: number,
  teacherUserId: number,
  workspace: CatalogWorkspaceValue = {},
): Promise<number> => {
  if (!sourceCourseId || !teacherUserId) {
    return sourceCourseId;
  }

  try {
    const listRes = await fetchGet({
      path: withCatalogQuery("/course/list", workspace),
      isSecure: true,
      ...catalogFetchParams(workspace),
    });
    const listJson = await listRes.json();
    const courses = Array.isArray(listJson?.courses) ? listJson.courses : [];
    const existing = courses.find(
      (item: { id?: number; user_id?: number; created_from_id?: number }) =>
        Number(item.created_from_id) === sourceCourseId &&
        Number(item.user_id) === teacherUserId,
    );
    const existingId = Number(existing?.id || 0);
    if (existingId > 0) {
      return existingId;
    }
  } catch {
    /* fall through to copy */
  }

  const copyRes = await fetchPostJson({
    path: "/course/copy",
    isSecure: true,
    ...catalogFetchParams(workspace),
    data: { id: sourceCourseId },
  });
  const copyJson = await copyRes.json();
  checkResponse(copyJson);
  const copiedId = Number(copyJson?.id || 0);
  return copiedId > 0 ? copiedId : sourceCourseId;
};
