export const MARATHON_HASH_STORAGE_KEY = "marathonHash";

export const isMarathonPublicPath = (pathname?: string | null) => {
  const path = String(pathname || "");
  return path === "/m" || path.startsWith("/m/");
};

export const marathonHashFromPathname = (pathname?: string | null) => {
  const match = String(pathname || "").match(/^\/m\/([^/]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
};

export const marathonLoginPath = (hash: string) =>
  hash ? `/m/${encodeURIComponent(hash)}` : "/m";

export const marathonCabinetPath = (hash: string) => marathonLoginPath(hash);

export const marathonLessonPath = (hash: string, lessonId: number | string) =>
  `${marathonLoginPath(hash)}/lessons/${lessonId}`;

export const publicMarathonUrl = (hash: string, origin?: string) => {
  const path = marathonLoginPath(hash);
  if (origin) return `${origin.replace(/\/$/, "")}${path}`;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
};

/** 401 on /m stays in the marathon login loop instead of /login. */
export const unauthorizedRedirectPath = (pathname?: string | null) => {
  const path = String(pathname || "");
  if (path === "/login" || path.startsWith("/login/")) return null;
  if (isMarathonPublicPath(path)) {
    const hash = marathonHashFromPathname(path);
    const loginPath = hash ? marathonLoginPath(hash) : "/m";
    const normalized = path.replace(/\/$/, "") || "/";
    return normalized === loginPath ? null : loginPath;
  }
  return "/login";
};

export const isTeacherMarathonPath = (pathname?: string | null) => {
  const path = String(pathname || "");
  return path === "/marathons" || path.startsWith("/marathons/");
};

export const marathonCardPath = (id: number | string) => `/marathons/${id}`;

export const marathonReviewTabPath = (id: number | string) =>
  `${marathonCardPath(id)}?tab=review`;

/** Teacher lesson review: copy view + answers of one participant. */
export const marathonReviewLessonPath = (
  marathonId: number | string,
  participantId: number | string,
  marathonLessonId: number | string,
) =>
  `${marathonCardPath(marathonId)}/review/${participantId}/${marathonLessonId}`;

export type TMarathonSessionProfile = {
  marathonHash?: string | null;
  origin?: string | null;
} | null;

/** Marathon session is profile hash or origin=marathon — never leftover storage alone. */
export const isMarathonSessionProfile = (
  profile?: TMarathonSessionProfile | unknown,
) => {
  const rec = (profile || {}) as {
    marathonHash?: string | null;
    origin?: string | null;
  };
  if (String(rec.marathonHash || "").trim()) return true;
  return String(rec.origin || "").trim().toLowerCase() === "marathon";
};

export const marathonHashFromProfile = (
  profile?: TMarathonSessionProfile | unknown,
) => {
  const rec = (profile || {}) as { marathonHash?: string | null };
  return String(rec.marathonHash || "").trim();
};
