/** Teacher + public marathon API paths (prefix `/api` added by the client). */
export const marathonApi = {
  list: "/marathon",
  create: "/marathon",
  one: (id: number | string) => `/marathon/${id}`,
  lessons: (id: number | string) => `/marathon/${id}/lessons`,
  lessonsOrder: (id: number | string) => `/marathon/${id}/lessons/order`,
  lessonItem: (id: number | string, marathonLessonId: number | string) =>
    `/marathon/${id}/lessons/${marathonLessonId}`,
  lessonOpen: (id: number | string, marathonLessonId: number | string) =>
    `/marathon/${id}/lessons/${marathonLessonId}/open`,
  lessonClose: (id: number | string, marathonLessonId: number | string) =>
    `/marathon/${id}/lessons/${marathonLessonId}/close`,
  lessonClearOverride: (id: number | string, marathonLessonId: number | string) =>
    `/marathon/${id}/lessons/${marathonLessonId}/clear-override`,
  progress: (id: number | string) => `/marathon/${id}/progress`,
  participantAnswers: (
    id: number | string,
    participantId: number | string,
    marathonLessonId: number | string,
  ) =>
    `/marathon/${id}/participants/${participantId}/lessons/${marathonLessonId}/answers`,
  participantReview: (
    id: number | string,
    participantId: number | string,
    marathonLessonId: number | string,
  ) =>
    `/marathon/${id}/participants/${participantId}/lessons/${marathonLessonId}/review`,
  allowlist: (id: number | string) => `/marathon/${id}/allowlist`,
  allowlistItem: (id: number | string, rowId: number | string) =>
    `/marathon/${id}/allowlist/${rowId}`,
  participants: (id: number | string) => `/marathon/${id}/participants`,
  participantActivate: (id: number | string, participantId: number | string) =>
    `/marathon/${id}/participants/${participantId}/activate`,
  participantDeactivate: (id: number | string, participantId: number | string) =>
    `/marathon/${id}/participants/${participantId}/deactivate`,
  participantCreate: (id: number | string) => `/marathon/${id}/participants`,
  stats: (id: number | string) => `/marathon/${id}/stats`,
  public: (hash: string) => `/marathon/public/${encodeURIComponent(hash)}`,
  join: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/join`,
  login: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/login`,
  forgot: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/forgot-password`,
  publicLessons: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/lessons`,
  publicLessonSubmit: (hash: string, lessonId: number | string) =>
    `/marathon/public/${encodeURIComponent(hash)}/lessons/${lessonId}/submit`,
  publicStats: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/stats`,
  publicLeaderboard: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/leaderboard`,
  dictionary: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/dictionary`,
  dictionaryLearned: (hash: string) =>
    `/marathon/public/${encodeURIComponent(hash)}/dictionary/learned`,
};
