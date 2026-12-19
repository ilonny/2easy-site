"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchGet } from "@/api";
import { useExAnswer } from "@/app/editor/hooks/useExAnswer";
import { lessonMediaSyncClient } from "@/app/lessons/mediaSync/lessonMediaSyncClient";
import {
  applyImageDrawOp,
  newImageDrawId,
  parseImageDrawState,
} from "./layer";
import {
  EMPTY_IMAGE_DRAW_STATE,
  imageDrawQId,
  type TImageDrawObject,
  type TImageDrawOp,
  type TImageDrawState,
} from "./types";

type TArgs = {
  lessonId: number;
  exId: number;
  imageIndex: number;
  sessionId: number;
  live: boolean;
  homework: boolean;
  canDraw: boolean;
  isTeacher: boolean;
  studentId?: number;
  activeStudentId?: number;
};

export const useImageDrawLayer = ({
  lessonId,
  exId,
  imageIndex,
  sessionId,
  live,
  homework,
  canDraw,
  isTeacher,
  studentId,
  activeStudentId,
}: TArgs) => {
  const [state, setState] = useState<TImageDrawState>(EMPTY_IMAGE_DRAW_STATE);
  const stateRef = useRef(state);
  stateRef.current = state;
  const undoRef = useRef<string[]>([]);

  const { writeAnswer, answers } = useExAnswer({
    student_id: studentId,
    lesson_id: lessonId,
    ex_id: exId,
    isTeacher,
    activeStudentId,
    enablePolling: homework,
    syncRemoteToStudent: homework,
  });

  const remoteHomework = useMemo(() => {
    const row = answers[imageDrawQId(imageIndex)];
    return parseImageDrawState(row?.answer);
  }, [answers, imageIndex]);

  useEffect(() => {
    if (!homework) return;
    setState(remoteHomework);
  }, [homework, remoteHomework]);

  useEffect(() => {
    if (!live || !lessonId || !exId) return;
    let cancelled = false;
    void (async () => {
      try {
        const query = new URLSearchParams({
          lesson_id: String(lessonId),
          ex_id: String(exId),
        });
        if (sessionId) query.set("session_id", String(sessionId));
        const res = await fetchGet({
          path: `/lesson/image-draw?${query.toString()}`,
          isSecure: true,
        });
        const data = await res?.json();
        const layer = Array.isArray(data?.layers)
          ? data.layers.find(
              (item: { image_index?: number }) =>
                Number(item.image_index) === imageIndex,
            )
          : null;
        if (!cancelled && layer?.state) {
          setState(parseImageDrawState(layer.state));
        }
      } catch {
        /* live catch-up also arrives over WS */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [exId, imageIndex, lessonId, live, sessionId]);

  useEffect(() => {
    if (!live) return;
    return lessonMediaSyncClient.subscribeImageDraw((detail) => {
      if (detail.exId !== exId || detail.imageIndex !== imageIndex) return;
      if (detail.state) {
        setState(parseImageDrawState(detail.state));
      }
    });
  }, [exId, imageIndex, live]);

  const commit = useCallback(
    (op: TImageDrawOp, undoId?: string) => {
      if (!canDraw) return;
      if (undoId) undoRef.current.push(undoId);
      const next = applyImageDrawOp(stateRef.current, op);
      setState(next);
      if (live) {
        lessonMediaSyncClient.sendImageDraw({
          exId,
          imageIndex,
          clientEventId: newImageDrawId(),
          op: op as unknown as Record<string, unknown>,
        });
        return;
      }
      if (homework) {
        void writeAnswer(imageDrawQId(imageIndex), JSON.stringify(next));
      }
    },
    [canDraw, exId, homework, imageIndex, live, writeAnswer],
  );

  const onUpsert = useCallback(
    (object: TImageDrawObject) => {
      commit({ op: "upsert", object }, object.id);
    },
    [commit],
  );

  const onDelete = useCallback(
    (id: string) => {
      commit({ op: "delete", id });
    },
    [commit],
  );

  const onClear = useCallback(() => {
    undoRef.current = [];
    commit({ op: "clear" });
  }, [commit]);

  const onUndo = useCallback(() => {
    const id = undoRef.current.pop();
    if (!id) return;
    commit({ op: "delete", id });
  }, [commit]);

  return { state, onUpsert, onDelete, onClear, onUndo };
};
