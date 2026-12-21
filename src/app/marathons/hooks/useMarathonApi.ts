"use client";

import {
  checkResponse,
  fetchDelete,
  fetchGet,
  fetchPostJson,
  fetchPut,
} from "@/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { marathonApi } from "../lib/apiPaths";
import {
  classifyMarathonAdd,
  lessonsFromAddResponse,
  marathonAddErrorMessage,
  marathonAddPayload,
  type TMarathonAddResponse,
} from "../lib/lessonCopies";
import {
  normalizeMarathon,
  unwrapList,
  unwrapMarathon,
} from "../lib/settings";
import type {
  TMarathon,
  TMarathonAllowlistRow,
  TMarathonLesson,
  TMarathonParticipant,
  TMarathonProgressPayload,
  TMarathonProgressRow,
} from "../lib/types";

const readJson = async (res: Response) => {
  const data = await res.json();
  return data;
};

export const useMarathonList = (enabled: boolean) =>
  useQuery({
    queryKey: ["marathons"],
    enabled,
    queryFn: async () => {
      let res = await fetchGet({ path: marathonApi.list, isSecure: true });
      let data = await readJson(res);
      if (data?.success === false && (data?.status === 404 || res.status === 404)) {
        res = await fetchGet({ path: "/marathon/list", isSecure: true });
        data = await readJson(res);
      }
      checkResponse(data, true);
      const rows = unwrapList<TMarathon>(data, ["marathons", "list", "data"])
        .map((row) => normalizeMarathon(row) as TMarathon)
        .filter(Boolean);
      return Promise.all(
        rows.map(async (row) => {
          if (
            row.active_participant_count != null ||
            row.participant_count != null
          ) {
            return row;
          }
          try {
            const participantsRes = await fetchGet({
              path: marathonApi.participants(row.id),
              isSecure: true,
            });
            const participantsData = await readJson(participantsRes);
            const participants = unwrapList<{
              status?: string;
              is_active?: boolean | number;
            }>(participantsData, ["participants", "list", "data"]);
            const active = participants.filter((item) =>
              item.status
                ? String(item.status).toLowerCase() === "active"
                : item.is_active !== false && item.is_active !== 0,
            ).length;
            return {
              ...row,
              participant_count: participants.length,
              active_participant_count: active,
            };
          } catch {
            return row;
          }
        }),
      );
    },
  });

export const useMarathon = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: ["marathon", id],
    enabled: enabled && id > 0,
    queryFn: async () => {
      const res = await fetchGet({
        path: marathonApi.one(id),
        isSecure: true,
      });
      const data = await readJson(res);
      checkResponse(data, true);
      return unwrapMarathon(data);
    },
  });

const readMarathonDetail = async (id: number) => {
  const res = await fetchGet({
    path: marathonApi.one(id),
    isSecure: true,
  });
  return readJson(res);
};

export const fetchMarathonLessons = async (id: number) => {
  const res = await fetchGet({
    path: marathonApi.lessons(id),
    isSecure: true,
  });
  const data = await readJson(res);
  const fromLessons = unwrapList<TMarathonLesson>(data, [
    "lessons",
    "list",
    "data",
  ]);
  if (data?.success !== false && (fromLessons.length || Array.isArray(data?.lessons))) {
    return fromLessons;
  }
  const detail = await readMarathonDetail(id);
  checkResponse(detail, true);
  return unwrapList<TMarathonLesson>(detail, ["lessons", "list", "data"]);
};

export const useMarathonLessons = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: ["marathon-lessons", id],
    enabled: enabled && id > 0,
    queryFn: () => fetchMarathonLessons(id),
  });

export const useMarathonParticipants = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: ["marathon-participants", id],
    enabled: enabled && id > 0,
    queryFn: async () => {
      const res = await fetchGet({
        path: marathonApi.participants(id),
        isSecure: true,
      });
      const data = await readJson(res);
      checkResponse(data, true);
      return unwrapList<TMarathonParticipant>(data, [
        "participants",
        "list",
        "data",
      ]);
    },
  });

export const useMarathonAllowlist = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: ["marathon-allowlist", id],
    enabled: enabled && id > 0,
    queryFn: async () => {
      const res = await fetchGet({
        path: marathonApi.allowlist(id),
        isSecure: true,
      });
      const data = await readJson(res);
      checkResponse(data, true);
      return unwrapList<TMarathonAllowlistRow>(data, [
        "allowlist",
        "emails",
        "list",
        "data",
      ]);
    },
  });

export const useMarathonProgress = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: ["marathon-progress", id],
    enabled: enabled && id > 0,
    queryFn: async (): Promise<TMarathonProgressPayload> => {
      const res = await fetchGet({
        path: marathonApi.progress(id),
        isSecure: true,
      });
      const data = await readJson(res);
      checkResponse(data, true);
      return {
        participants: unwrapList<TMarathonParticipant>(data, [
          "participants",
          "list",
        ]),
        lessons: unwrapList<TMarathonLesson>(data, ["lessons", "list", "data"]),
        progress: unwrapList<TMarathonProgressRow>(data, [
          "progress",
          "list",
          "data",
        ]),
      };
    },
  });

export const useMarathonMutations = (id?: number) => {
  const queryClient = useQueryClient();
  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["marathons"] });
    if (id) {
      await queryClient.invalidateQueries({ queryKey: ["marathon", id] });
      await queryClient.invalidateQueries({
        queryKey: ["marathon-lessons", id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["marathon-participants", id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["marathon-allowlist", id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["marathon-progress", id],
      });
    }
  };

  const create = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      let res = await fetchPostJson({
        path: marathonApi.create,
        isSecure: true,
        data: payload,
      });
      let data = await readJson(res);
      if (data?.success === false && (data?.status === 404 || res.status === 404)) {
        res = await fetchPostJson({
          path: "/marathon/create",
          isSecure: true,
          data: payload,
        });
        data = await readJson(res);
      }
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await fetchPut({
        path: marathonApi.one(id || 0),
        isSecure: true,
        data: payload,
      });
      const data = await readJson(res);
      if (!data?.success && data?.status === 404) {
        const fallback = await fetchPostJson({
          path: marathonApi.one(id || 0),
          isSecure: true,
          data: payload,
        });
        const fallbackData = await readJson(fallback);
        checkResponse(fallbackData);
        return fallbackData;
      }
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const addLesson = useMutation({
    mutationFn: async ({
      sourceId,
      is2easy,
    }: {
      sourceId: number;
      is2easy?: boolean;
    }) => {
      const marathonId = id || 0;
      const lessonsBefore = await fetchMarathonLessons(marathonId);
      const postRes = await fetchPostJson({
        path: marathonApi.lessons(marathonId),
        isSecure: true,
        data: marathonAddPayload(sourceId),
      });
      const postData = (await readJson(postRes)) as TMarathonAddResponse;
      const status = Number(postData?.status || postRes.status || 0);
      if (postData?.success === false) {
        const error = new Error(
          marathonAddErrorMessage({
            is2easy,
            status,
            serverMessage: postData?.message,
          }),
        ) as Error & { status?: number; is2easy?: boolean };
        error.status = status;
        error.is2easy = is2easy;
        throw error;
      }
      const fromPost = lessonsFromAddResponse(postData);
      const lessonsAfter = fromPost.length
        ? fromPost
        : await fetchMarathonLessons(marathonId);
      return {
        postData,
        lessonsBefore,
        lessonsAfter,
        sourceId,
        is2easy: Boolean(is2easy),
        classification: classifyMarathonAdd({
          sourceId,
          postData,
          lessonsBefore,
          lessonsAfter,
        }),
      };
    },
    onSuccess: invalidate,
  });

  const removeLesson = useMutation({
    mutationFn: async (marathonLessonId: number) => {
      const marathonId = id || 0;
      const rowId = Number(marathonLessonId || 0);
      if (!rowId) {
        throw new Error("Некорректный урок марафона");
      }
      const delRes = await fetchDelete({
        path: marathonApi.lessonItem(marathonId, rowId),
        isSecure: true,
        data: {},
      });
      const delData = await readJson(delRes);
      checkResponse(delData);
      if (delData?.success === false) {
        throw new Error(delData?.message || "Не удалось убрать урок из марафона");
      }
      return delData;
    },
    onSuccess: invalidate,
  });

  const reorderLessons = useMutation({
    mutationFn: async (marathonLessonIds: number[]) => {
      const marathonId = id || 0;
      const order = marathonLessonIds.filter((rowId) => rowId > 0);
      if (!order.length) return { success: true };
      const orderRes = await fetchPut({
        path: marathonApi.lessonsOrder(marathonId),
        isSecure: true,
        data: { marathon_lesson_ids: order, lesson_ids: order },
      });
      const orderData = await readJson(orderRes);
      if (orderData?.success === false) {
        const orderPost = await fetchPostJson({
          path: marathonApi.lessonsOrder(marathonId),
          isSecure: true,
          data: { marathon_lesson_ids: order, lesson_ids: order },
        });
        const orderPostData = await readJson(orderPost);
        checkResponse(orderPostData, true);
        if (orderPostData?.success === false) {
          throw new Error(orderPostData?.message || "Не удалось сохранить порядок");
        }
        return orderPostData;
      }
      return orderData;
    },
    onSuccess: invalidate,
  });

  const addAllowlist = useMutation({
    mutationFn: async (emails: string[]) => {
      const res = await fetchPostJson({
        path: marathonApi.allowlist(id || 0),
        isSecure: true,
        data: { emails },
      });
      const data = await readJson(res);
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const removeAllowlist = useMutation({
    mutationFn: async (row: TMarathonAllowlistRow) => {
      const res = await fetchDelete({
        path: row.id
          ? marathonApi.allowlistItem(id || 0, row.id)
          : marathonApi.allowlist(id || 0),
        isSecure: true,
        data: { email: row.email, id: row.id },
      });
      const data = await readJson(res);
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const setParticipantActive = useMutation({
    mutationFn: async ({
      participantId,
      active,
    }: {
      participantId: number;
      active: boolean;
    }) => {
      const res = await fetchPostJson({
        path: active
          ? marathonApi.participantActivate(id || 0, participantId)
          : marathonApi.participantDeactivate(id || 0, participantId),
        isSecure: true,
        data: {},
      });
      const data = await readJson(res);
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const addParticipant = useMutation({
    mutationFn: async (email: string) => {
      const res = await fetchPostJson({
        path: marathonApi.participantCreate(id || 0),
        isSecure: true,
        data: { email },
      });
      const data = await readJson(res);
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const setLessonOverride = useMutation({
    mutationFn: async ({
      marathonLessonId,
      open,
    }: {
      marathonLessonId: number;
      open: boolean | null;
    }) => {
      const path =
        open === null
          ? marathonApi.lessonClearOverride(id || 0, marathonLessonId)
          : open
            ? marathonApi.lessonOpen(id || 0, marathonLessonId)
            : marathonApi.lessonClose(id || 0, marathonLessonId);
      const res = await fetchPostJson({
        path,
        isSecure: true,
        data: {},
      });
      const data = await readJson(res);
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async () => {
      const res = await fetchDelete({
        path: marathonApi.one(id || 0),
        isSecure: true,
      });
      const data = await readJson(res);
      checkResponse(data);
      return data;
    },
    onSuccess: invalidate,
  });

  const reviewLesson = useMutation({
    mutationFn: async ({
      participantId,
      marathonLessonId,
      approved,
    }: {
      participantId: number;
      marathonLessonId: number;
      approved: boolean;
    }) => {
      const res = await fetchPostJson({
        path: marathonApi.participantReview(
          id || 0,
          participantId,
          marathonLessonId,
        ),
        isSecure: true,
        data: { approved },
      });
      const data = await readJson(res);
      checkResponse(data);
      if (data?.success !== true) {
        throw new Error(data?.message || "Не удалось проверить урок");
      }
      return data;
    },
    onSuccess: invalidate,
  });

  return {
    create,
    update,
    addLesson,
    removeLesson,
    reorderLessons,
    addAllowlist,
    removeAllowlist,
    setParticipantActive,
    addParticipant,
    setLessonOverride,
    reviewLesson,
    remove,
  };
};
