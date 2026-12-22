"use client";

import { fetchPostJson, getBaseUrl } from "@/api";
import { getTokenFromLocalStorage } from "@/auth/utils";
import i18n from "@/i18n/config";
import { toast } from "react-toastify";
import { publishLessonMediaPlay } from "./publishLessonMediaPlay";
import {
  IDLE_LESSON_TIMER,
  LESSON_MEDIA_CATCH_UP_MS,
  LESSON_MEDIA_WS_PATH,
  type TLessonMediaKind,
  type TLessonMediaPlayRequest,
  type TLessonMiniGameDetail,
  type TLessonMiniGameSend,
  type TLessonImageDrawDetail,
  type TLessonImageDrawSend,
  type TLessonTimerState,
  type TLessonTimerStatus,
} from "./types";

type TRole = "teacher" | "student";

type TIncoming = {
  type?: string;
  server_time_ms?: number;
  command_id?: number;
  ex_id?: number;
  kind?: string;
  media_index?: number;
  position_sec?: number;
  action?: string;
  scroll?: boolean;
  status?: string;
  duration_sec?: number;
  ends_at_ms?: number | null;
  remaining_ms?: number | null;
  updated_at_ms?: number;
  client_event_id?: string;
  actor_id?: string;
  revision?: number;
  state?: Record<string, unknown>;
  session_id?: number;
  image_index?: number;
  op?: Record<string, unknown>;
  cleared?: boolean;
};

type TTimerListener = (state: TLessonTimerState) => void;
type TMiniGameListener = (detail: TLessonMiniGameDetail) => void;
type TImageDrawListener = (detail: TLessonImageDrawDetail) => void;

const wsUrl = (lessonId: number, sessionId: number) => {
  const token = getTokenFromLocalStorage();
  const wsBase = String(getBaseUrl() || "").replace(/^http/i, "ws");
  const params = new URLSearchParams({ lesson_id: String(lessonId) });
  if (sessionId) params.set("session_id", String(sessionId));
  if (token) params.set("token", token);
  return `${wsBase}${LESSON_MEDIA_WS_PATH}?${params.toString()}`;
};

const parseTimerStatus = (raw?: string): TLessonTimerStatus | null => {
  if (
    raw === "idle" ||
    raw === "running" ||
    raw === "paused" ||
    raw === "finished"
  ) {
    return raw;
  }
  return null;
};

class LessonMediaSyncClient {
  private ws: WebSocket | null = null;
  private lessonId = 0;
  private role: TRole | null = null;
  private shouldReconnect = false;
  private generation = 0;
  private ready = false;
  private clockOffsetMs = 0;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private timerState: TLessonTimerState = IDLE_LESSON_TIMER;
  private timerListeners = new Set<TTimerListener>();
  private miniGameListeners = new Set<TMiniGameListener>();
  private imageDrawListeners = new Set<TImageDrawListener>();
  private readyListeners = new Set<() => void>();
  /** Last mini-game snapshot per ex — survives late exercise mount after WS catch-up. */
  private lastMiniGameByEx = new Map<number, TLessonMiniGameDetail>();
  private lastImageDrawByKey = new Map<string, TLessonImageDrawDetail>();
  private sessionId = 0;

  connect(lessonId: number, role: TRole, sessionId = 0) {
    this.teardownSocket();
    if (this.lessonId !== lessonId || this.sessionId !== sessionId) {
      // New lesson: clear local timer. Same lesson reconnect/reload keeps
      // last known state until server snapshot arrives.
      this.timerState = IDLE_LESSON_TIMER;
      this.emitTimer(IDLE_LESSON_TIMER);
      this.lastMiniGameByEx.clear();
      this.lastImageDrawByKey.clear();
    }
    this.lessonId = lessonId;
    this.sessionId = sessionId;
    this.role = role;
    this.shouldReconnect = true;
    this.generation += 1;
    this.open(this.generation);
  }

  disconnect() {
    this.shouldReconnect = false;
    this.role = null;
    // Keep timerState so a brief remount / reload handshake does not flash idle
    // before WS/HTTP catch-up restores the teacher-controlled server state.
    this.teardownSocket();
  }

  /** Restore timer from GET /lesson-focus after reload (server is source of truth). */
  applyTimerSnapshot(raw: {
    command_id?: number;
    status?: string;
    duration_sec?: number;
    ends_at_ms?: number | null;
    remaining_ms?: number | null;
    updated_at_ms?: number;
    server_time_ms?: number;
  } | null) {
    if (!raw) {
      if (this.timerState.status !== "idle") {
        this.emitTimer({
          ...IDLE_LESSON_TIMER,
          clockOffsetMs: this.clockOffsetMs,
          serverTimeMs: Date.now() + this.clockOffsetMs,
        });
      }
      return;
    }
    if (raw.server_time_ms) {
      this.clockOffsetMs = Number(raw.server_time_ms) - Date.now();
    }
    this.applyTimerMessage({
      type: "timer",
      ...raw,
      server_time_ms: raw.server_time_ms || Date.now() + this.clockOffsetMs,
    });
  }

  isOpen() {
    return this.ready && this.ws?.readyState === WebSocket.OPEN;
  }

  getClockOffsetMs() {
    return this.clockOffsetMs;
  }

  getTimerState() {
    return this.timerState;
  }

  subscribeTimer(listener: TTimerListener) {
    this.timerListeners.add(listener);
    listener(this.timerState);
    return () => {
      this.timerListeners.delete(listener);
    };
  }

  getLastMiniGame(exId: number) {
    return this.lastMiniGameByEx.get(exId) || null;
  }

  subscribeMiniGame(listener: TMiniGameListener) {
    this.miniGameListeners.add(listener);
    // Replay cached catch-up so exercises mounted after WS hello still hydrate.
    this.lastMiniGameByEx.forEach((detail) => {
      listener(detail);
    });
    return () => {
      this.miniGameListeners.delete(listener);
    };
  }

  /** Fires once the socket has received hello. Catch-up is sent before hello. */
  subscribeReady(listener: () => void) {
    this.readyListeners.add(listener);
    if (this.ready) listener();
    return () => {
      this.readyListeners.delete(listener);
    };
  }

  subscribeImageDraw(listener: TImageDrawListener) {
    this.imageDrawListeners.add(listener);
    this.lastImageDrawByKey.forEach((detail) => {
      listener(detail);
    });
    return () => {
      this.imageDrawListeners.delete(listener);
    };
  }

  sendImageDraw(payload: TLessonImageDrawSend) {
    if (!this.isOpen() || !this.ws) return false;
    this.ws.send(
      JSON.stringify({
        type: "image_draw",
        ex_id: payload.exId,
        image_index: payload.imageIndex,
        client_event_id: payload.clientEventId,
        op: payload.op,
      }),
    );
    return true;
  }

  sendMiniGame(payload: TLessonMiniGameSend) {
    if (!this.isOpen() || !this.ws) return false;
    this.ws.send(
      JSON.stringify({
        type: "mini_game",
        ex_id: payload.exId,
        client_event_id: payload.clientEventId,
        base_revision: payload.baseRevision,
        state: payload.state,
      }),
    );
    return true;
  }

  startTimer(durationSec: number) {
    this.sendTimerCommand({ type: "timer_start", duration_sec: durationSec });
  }

  pauseTimer() {
    this.sendTimerCommand({ type: "timer_pause" });
  }

  resumeTimer() {
    this.sendTimerCommand({ type: "timer_resume" });
  }

  resetTimer() {
    this.sendTimerCommand({ type: "timer_reset" });
  }

  private sendTimerCommand(payload: Record<string, unknown>) {
    if (!this.isOpen() || !this.ws) {
      toast(i18n.t("lessons.timer.notConnected"), { type: "error" });
      return;
    }
    this.ws.send(JSON.stringify(payload));
  }

  private emitTimer(state: TLessonTimerState) {
    this.timerState = state;
    this.timerListeners.forEach((listener) => {
      listener(state);
    });
  }

  private applyTimerMessage(msg: TIncoming) {
    const status = parseTimerStatus(msg.status);
    if (!status) return;
    const serverTimeMs = Number(msg.server_time_ms || Date.now());
    this.emitTimer({
      commandId: Number(msg.command_id || 0),
      status,
      durationSec: Math.max(0, Number(msg.duration_sec || 0)),
      endsAtMs:
        msg.ends_at_ms == null || msg.ends_at_ms === undefined
          ? null
          : Number(msg.ends_at_ms),
      remainingMs:
        msg.remaining_ms == null || msg.remaining_ms === undefined
          ? null
          : Number(msg.remaining_ms),
      updatedAtMs: Number(msg.updated_at_ms || serverTimeMs),
      serverTimeMs,
      clockOffsetMs: this.clockOffsetMs,
    });
  }

  private applyMiniGameMessage(msg: TIncoming) {
    const exId = Number(msg.ex_id || 0);
    const revision = Number(msg.revision || 0);
    const clientEventId = String(msg.client_event_id || "");
    const state = msg.state;
    if (!exId || !revision || !clientEventId) return;
    if (!state || typeof state !== "object") return;
    const prev = this.lastMiniGameByEx.get(exId);
    if (prev && prev.revision >= revision) return;
    const detail: TLessonMiniGameDetail = {
      commandId: Number(msg.command_id || 0),
      exId,
      clientEventId,
      actorId: String(msg.actor_id || ""),
      revision,
      serverTimeMs: Number(msg.server_time_ms || Date.now()),
      clockOffsetMs: this.clockOffsetMs,
      state,
    };
    this.lastMiniGameByEx.set(exId, detail);
    this.miniGameListeners.forEach((listener) => {
      listener(detail);
    });
  }

  private applyImageDrawMessage(msg: TIncoming) {
    const exId = Number(msg.ex_id || 0);
    const imageIndex = Number(msg.image_index);
    const revision = Number(msg.revision || 0);
    const state = msg.state;
    if (!exId || !Number.isInteger(imageIndex) || imageIndex < 0) return;
    if (!state || typeof state !== "object") return;
    const key = `${exId}:${imageIndex}`;
    const prev = this.lastImageDrawByKey.get(key);
    if (prev && prev.revision > revision) return;
    const detail: TLessonImageDrawDetail = {
      kind: msg.kind === "op" ? "op" : "snapshot",
      sessionId: Number(msg.session_id || this.sessionId || 0),
      exId,
      imageIndex,
      revision,
      actorId: msg.actor_id,
      clientEventId: msg.client_event_id,
      op: msg.op,
      state,
      cleared: !!msg.cleared,
    };
    this.lastImageDrawByKey.set(key, detail);
    this.imageDrawListeners.forEach((listener) => {
      listener(detail);
    });
  }

  private teardownSocket() {
    this.generation += 1;
    this.ready = false;
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const ws = this.ws;
    this.ws = null;
    if (ws && ws.readyState < WebSocket.CLOSING) {
      ws.close();
    }
  }

  private open(gen: number) {
    if (!this.lessonId || gen !== this.generation) return;
    const ws = new WebSocket(wsUrl(this.lessonId, this.sessionId));
    this.ws = ws;
    void import("@/lib/otel/actions").then(({ traceUserAction }) => {
      traceUserAction("ws.connect", { "ws.path": "/api/lesson/media/ws" });
    });
    this.ready = false;

    ws.onopen = () => {
      if (gen !== this.generation || this.ws !== ws) {
        ws.close();
      }
    };

    ws.onmessage = (event) => {
      if (gen !== this.generation || this.ws !== ws) return;
      let msg: TIncoming | null = null;
      try {
        msg = JSON.parse(String(event.data)) as TIncoming;
      } catch {
        return;
      }
      if (!msg?.type) return;

      if ((msg.type === "hello" || msg.type === "pong") && msg.server_time_ms) {
        this.clockOffsetMs = Number(msg.server_time_ms) - Date.now();
      }

      if (msg.type === "hello") {
        this.ready = true;
        this.startPing(gen);
        this.readyListeners.forEach((listener) => listener());
        return;
      }

      if (msg.type === "timer") {
        this.applyTimerMessage(msg);
        return;
      }

      if (msg.type === "mini_game") {
        this.applyMiniGameMessage(msg);
        return;
      }

      if (msg.type === "image_draw") {
        this.applyImageDrawMessage(msg);
        return;
      }

      if (msg.type !== "play" || this.role !== "student") return;
      const kind: TLessonMediaKind | null =
        msg.kind === "video" ? "video" : msg.kind === "audio" ? "audio" : null;
      const serverTimeMs = Number(msg.server_time_ms || 0);
      const commandId = Number(msg.command_id || 0);
      const exId = Number(msg.ex_id || 0);
      if (!kind || !commandId || !exId || !serverTimeMs) return;
      if (Date.now() + this.clockOffsetMs - serverTimeMs > LESSON_MEDIA_CATCH_UP_MS) {
        return;
      }
      publishLessonMediaPlay({
        commandId,
        exId,
        kind,
        mediaIndex: Number(msg.media_index || 0),
        positionSec: Number(msg.position_sec || 0),
        serverTimeMs,
        clockOffsetMs: this.clockOffsetMs,
        action: msg.action === "pause" ? "pause" : "play",
        scroll: msg.scroll !== false,
      });
    };

    ws.onclose = () => {
      if (gen !== this.generation) return;
      this.ready = false;
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (!this.shouldReconnect) return;
      this.reconnectTimer = setTimeout(() => this.open(gen), 1500);
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  private startPing(gen: number) {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = setInterval(() => {
      if (gen !== this.generation || this.ws?.readyState !== WebSocket.OPEN) return;
      this.ws.send(JSON.stringify({ type: "ping" }));
    }, 20000);
  }
}

export const lessonMediaSyncClient = new LessonMediaSyncClient();

export const requestSyncedPlay = (getPayload: () => TLessonMediaPlayRequest) => {
  const payload = getPayload();
  void (async () => {
    try {
      const res = await fetchPostJson({
        path: "/lesson-focus",
        isSecure: true,
        data: {
          lesson_id: payload.lesson_id,
          ex_id: payload.ex_id,
          kind: payload.kind,
          media_index: payload.media_index,
          position_sec: payload.position_sec,
          action: payload.action,
          scroll: payload.scroll,
        },
      });
      const data = await res?.json();
      if (!data?.success) {
        toast(i18n.t("lessons.syncMedia.notConnected"), { type: "error" });
      }
    } catch {
      toast(i18n.t("lessons.syncMedia.notConnected"), { type: "error" });
    }
  })();
};
