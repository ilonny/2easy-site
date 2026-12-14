/** Safe same-origin relative path for ?returnTo= (no protocol-relative //). */
export const safeInternalPath = (value: string | null | undefined) =>
  value && value.startsWith("/") && !value.startsWith("//") ? value : "";

/** Append ?returnTo=… to an editor (or other) path. */
export const withReturnTo = (path: string, returnTo?: string | null) => {
  const safe = safeInternalPath(returnTo);
  if (!safe) return path;
  const [base, qs] = path.split("?");
  const params = new URLSearchParams(qs || "");
  params.set("returnTo", safe);
  const next = params.toString();
  return next ? `${base}?${next}` : base;
};

export const courseReturnTo = (
  courseId: string | number,
  opts?: { studentId?: string | number | null; isStudent?: boolean },
) => {
  const base = opts?.isStudent
    ? `/student-account/course/${courseId}`
    : `/course/${courseId}`;
  const sid = opts?.studentId;
  if (sid != null && String(sid).trim() !== "") {
    return `${base}?student_id=${encodeURIComponent(String(sid))}`;
  }
  return base;
};
