"use client";

import { useEffect } from "react";
import { fetchGet } from "@/api";
import { lessonMediaSyncClient } from "./lessonMediaSyncClient";
import { publishLessonMediaPlay } from "./publishLessonMediaPlay";
import { LESSON_MEDIA_CATCH_UP_MS, type TLessonMediaKind } from "./types";

type TRole = "teacher" | "student";

export function useLessonMediaSync({
  lessonId,
  enabled,
  role,
  sessionId = 0,
}: {
  lessonId: number;
  enabled: boolean;
  role: TRole | null;
  sessionId?: number;
}) {
  useEffect(() => {
    if (!enabled || !lessonId || !role) return;
    lessonMediaSyncClient.connect(lessonId, role, sessionId);
    return () => lessonMediaSyncClient.disconnect();
  }, [enabled, lessonId, role, sessionId]);

  // Restore timer (and student media) from HTTP so page reload keeps
  // teacher-controlled timer state even before / without WS catch-up.
  useEffect(() => {
    if (!enabled || !lessonId || !role) return;
    let stop = false;
    let timer = 0;

    const tick = async () => {
      if (stop) return;
      try {
        const res = await fetchGet({
          path: `/lesson-focus?lesson_id=${lessonId}`,
          isSecure: true,
        });
        const data = await res?.json();
        const serverNow = Number(data?.server_now_ms || 0);
        const focusTimer = data?.focus?.timer;
        if (focusTimer && focusTimer.status && focusTimer.status !== "idle") {
          lessonMediaSyncClient.applyTimerSnapshot({
            ...focusTimer,
            server_time_ms: serverNow || Date.now(),
          });
        } else if (focusTimer?.status === "idle") {
          // Teacher reset — clear local countdown after reload too.
          lessonMediaSyncClient.applyTimerSnapshot(null);
        }

        if (role === "student") {
          const media = data?.focus?.media;
          const serverTimeMs = Number(media?.server_time_ms || 0);
          const kind: TLessonMediaKind | null =
            media?.kind === "video"
              ? "video"
              : media?.kind === "audio"
                ? "audio"
                : null;
          if (
            kind &&
            serverNow &&
            serverTimeMs &&
            serverNow - serverTimeMs < LESSON_MEDIA_CATCH_UP_MS &&
            serverNow - serverTimeMs > -5000
          ) {
            publishLessonMediaPlay({
              commandId: Number(media.command_id || 0),
              exId: Number(media.ex_id || data?.focus?.ex_id || 0),
              kind,
              mediaIndex: Number(media.media_index || 0),
              positionSec: Number(media.position_sec || 0),
              serverTimeMs,
              clockOffsetMs: serverNow - Date.now(),
              action: media.action === "pause" ? "pause" : "play",
              scroll: media.scroll !== false,
            });
          }
        }
      } catch {
        /* ignore */
      }
      if (!stop) {
        timer = window.setTimeout(() => {
          void tick();
        }, lessonMediaSyncClient.isOpen() ? 4000 : 1200);
      }
    };

    timer = window.setTimeout(() => {
      void tick();
    }, 200);

    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [enabled, lessonId, role]);
}
