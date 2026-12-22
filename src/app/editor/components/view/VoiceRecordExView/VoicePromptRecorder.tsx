"use client";

import { FC, useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@nextui-org/react";
import { fetchPostMultipart } from "@/api";
import { uuidv4 } from "@/app/editor/helpers";
import { T } from "@/i18n/T";
import {
  MAX_CLIPS_PER_PROMPT,
  MAX_CLIP_MS,
  TVoiceAuthorRole,
  TVoiceClip,
  WAVEFORM_BARS,
} from "../../editor/VoiceRecord/types";
import { VoiceClipRow } from "./VoiceClipRow";
import { WaveformBars } from "./WaveformBars";
import {
  BRAND,
  downsamplePeaks,
  extForMime,
  formatDuration,
  pickRecorderMime,
  RECORD_RED,
} from "./voiceUtils";

type TProps = {
  clips: TVoiceClip[];
  canRecord: boolean;
  canDelete?: boolean;
  showPreviewHint?: boolean;
  /** Return false to keep the mic visible but skip recording. */
  onBeforeRecord?: () => boolean;
  /** Current actor — stamped on new clips. */
  authorRole: TVoiceAuthorRole;
  authorName: string;
  authorId?: number;
  onChange: (clips: TVoiceClip[]) => void;
};

export const VoicePromptRecorder: FC<TProps> = ({
  clips,
  canRecord,
  canDelete,
  showPreviewHint,
  onBeforeRecord,
  authorRole,
  authorName,
  authorId,
  onChange,
}) => {
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [livePeaks, setLivePeaks] = useState<number[]>(
    () => Array(WAVEFORM_BARS).fill(0.08),
  );
  const [micError, setMicError] = useState<string | null>(null);
  const [pulse, setPulse] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const peaksSampleRef = useRef<number[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number>(0);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const discardRef = useRef(false);
  const mimeRef = useRef("");
  const clipsRef = useRef(clips);
  clipsRef.current = clips;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const authorRef = useRef({ authorRole, authorName, authorId });
  authorRef.current = { authorRole, authorName, authorId };

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopTracks(), [stopTracks]);

  const tickWave = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs((data[i] - 128) / 128);
      sum += v;
      if (v > peak) peak = v;
    }
    const avg = sum / data.length;
    // Emphasize peaks so Telegram-like bars look alive, not a flat dotted line.
    const amp = Math.min(1, Math.max(avg * 4.5, peak * 1.8));
    peaksSampleRef.current.push(amp);
    setLivePeaks((prev) => {
      const next = prev.slice(1);
      next.push(Math.max(0.2, amp));
      return next;
    });
    setPulse(amp > 0.18);
    rafRef.current = requestAnimationFrame(tickWave);
  }, []);

  const uploadClip = useCallback(async (blob: Blob, draft: TVoiceClip) => {
    const mime = blob.type || mimeRef.current || "audio/webm";
    const file = new File(
      [blob],
      `voice-${draft.id}.${extForMime(mime)}`,
      { type: mime.split(";")[0] },
    );
    const fd = new FormData();
    fd.append("image", file);
    try {
      const res = await fetchPostMultipart({
        path: "/upload-photos",
        data: fd,
        isSecure: true,
      });
      const json = await res.json();
      const path = json?.attachments?.[0]?.path as string | undefined;
      if (!path) throw new Error("upload failed");
      // Drop blob URL once uploaded — sticky localUrl blocked live peer sync.
      return { ...draft, path, uploading: false, localUrl: undefined };
    } catch {
      // Keep localUrl so the clip does not vanish if upload fails.
      return { ...draft, uploading: false };
    }
  }, []);

  const finishRecording = useCallback(
    async (discard: boolean) => {
      discardRef.current = discard;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      } else {
        stopTracks();
        setRecording(false);
      }
    },
    [stopTracks],
  );

  const startRecording = useCallback(async () => {
    if (!canRecord || clipsRef.current.length >= MAX_CLIPS_PER_PROMPT) return;
    if (onBeforeRecord && !onBeforeRecord()) return;
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = pickRecorderMime();
      mimeRef.current = mime;
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      peaksSampleRef.current = [];
      discardRef.current = false;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyserRef.current = analyser;
        setLivePeaks(Array(WAVEFORM_BARS).fill(0.08));
        rafRef.current = requestAnimationFrame(tickWave);
      }

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const durationMs = Math.min(
          Date.now() - startedAtRef.current,
          MAX_CLIP_MS,
        );
        stopTracks();
        setRecording(false);
        setElapsedMs(0);
        setPulse(false);
        mediaRecorderRef.current = null;

        if (discardRef.current || !chunksRef.current.length) {
          chunksRef.current = [];
          return;
        }

        const firstChunk = chunksRef.current[0];
        const chunkType =
          firstChunk && typeof firstChunk === "object" && "type" in firstChunk
            ? String((firstChunk as Blob).type || "")
            : "";
        const blobType = mimeRef.current || chunkType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: blobType });
        chunksRef.current = [];
        const peaks = downsamplePeaks(peaksSampleRef.current);
        const localUrl = URL.createObjectURL(blob);
        const author = authorRef.current;
        const draft: TVoiceClip = {
          id: uuidv4(),
          path: "",
          durationMs: durationMs || 500,
          peaks,
          localUrl,
          uploading: true,
          authorRole: author.authorRole,
          authorName: author.authorName,
          authorId: author.authorId,
        };
        const withDraft = [...clipsRef.current, draft];
        onChangeRef.current(withDraft);
        const uploaded = await uploadClip(blob, draft);
        // Merge onto latest clips (poll may have raced).
        const latest = clipsRef.current;
        const base = latest.some((c) => c.id === draft.id) ? latest : withDraft;
        if (!uploaded.path) {
          // Keep the local draft visible; do not push a path-less row that
          // would trigger an empty server write.
          onChangeRef.current(
            base.map((c) =>
              c.id === draft.id
                ? { ...c, ...uploaded, uploading: false, localUrl }
                : c,
            ),
          );
          setMicError("upload");
          return;
        }
        onChangeRef.current(
          base.map((c) => (c.id === draft.id ? { ...c, ...uploaded } : c)),
        );
      };

      recorder.start(100);
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        const ms = Date.now() - startedAtRef.current;
        setElapsedMs(ms);
        if (ms >= MAX_CLIP_MS) {
          void finishRecording(false);
        }
      }, 200);
    } catch {
      stopTracks();
      setMicError("mic");
      setRecording(false);
    }
  }, [canRecord, finishRecording, onBeforeRecord, stopTracks, tickWave, uploadClip]);

  const onDeleteClip = useCallback(
    (id: string) => {
      onChange(clips.filter((c) => c.id !== id));
    },
    [clips, onChange],
  );

  const atLimit = clips.length >= MAX_CLIPS_PER_PROMPT;

  return (
    <div className="flex flex-col gap-3 w-full min-w-0">
      <div className="flex flex-col gap-3 w-full min-w-0">
        {clips.map((clip) => {
          const role = clip.authorRole || "student";
          const own =
            !clip.authorId ||
            (!!authorId &&
              Number(clip.authorId) === Number(authorId) &&
              role === authorRole);
          return (
            <VoiceClipRow
              key={clip.id}
              clip={clip}
              canDelete={(canDelete ?? canRecord) && own}
              onDelete={() => onDeleteClip(clip.id)}
            />
          );
        })}
      </div>

      {recording ? (
        <div
          className="flex items-center gap-2 sm:gap-3 w-full rounded-2xl px-3 py-2.5"
          style={{ background: "#FDECEC", border: "1px solid #F5C2C0" }}
        >
          <button
            type="button"
            className="shrink-0 w-10 h-10 flex items-center justify-center rounded-full text-[#C62828] hover:bg-white/60"
            onClick={() => void finishRecording(true)}
            aria-label="Cancel"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v10h-2V9zm4 0h2v10h-2V9zM7 9h2v10H7V9z" />
            </svg>
          </button>
          <div
            className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center"
            style={{
              background: RECORD_RED,
              boxShadow: pulse
                ? "0 0 0 8px rgba(229,57,53,0.2)"
                : "0 0 0 4px rgba(229,57,53,0.12)",
              transition: "box-shadow 120ms ease",
            }}
          >
            <span className="w-3 h-3 rounded-sm bg-white" />
          </div>
          <div className="flex-1 min-w-0">
            <WaveformBars peaks={livePeaks} live />
          </div>
          <span
            className="text-sm font-semibold tabular-nums shrink-0 w-12 text-right"
            style={{ color: RECORD_RED }}
          >
            {formatDuration(elapsedMs)}
          </span>
          <Button
            radius="full"
            size="sm"
            className="text-white font-medium shrink-0 px-4"
            style={{ background: BRAND }}
            onClick={() => void finishRecording(false)}
          >
            <T k="editor.voiceStop" defaultText="Стоп" />
          </Button>
        </div>
      ) : (
        canRecord &&
        !atLimit && (
          <div className="flex flex-col items-center gap-2 py-3">
            <button
              type="button"
              onClick={() => void startRecording()}
              className="relative flex items-center justify-center rounded-full text-white"
              style={{
                width: 64,
                height: 64,
                background: BRAND,
                boxShadow:
                  "0 0 0 8px rgba(63,40,198,0.12), 0 0 0 16px rgba(63,40,198,0.06)",
              }}
              aria-label="Record"
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 14a3 3 0 003-3V6a3 3 0 10-6 0v5a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 0014 0h-2zM11 19v3h2v-3h-2z" />
              </svg>
            </button>
            <p className="text-xs text-[#9B93B5] mt-4">
              {showPreviewHint ? (
                <T
                  k="editor.voicePreviewHint"
                  defaultText="Здесь ученик запишет голос"
                />
              ) : (
                <T
                  k="editor.voiceTapToRecord"
                  defaultText="Нажмите, чтобы записать"
                />
              )}
            </p>
          </div>
        )
      )}

      {micError === "mic" && (
        <p className="text-sm text-danger text-center">
          <T
            k="editor.voiceMicDenied"
            defaultText="Нет доступа к микрофону"
          />
        </p>
      )}
      {micError === "upload" && (
        <p className="text-sm text-danger text-center">
          <T
            k="editor.voiceUploadFailed"
            defaultText="Не удалось сохранить запись. Попробуйте ещё раз"
          />
        </p>
      )}

      {!canRecord && !clips.length && (
        <p className="text-sm text-[#9B93B5] text-center py-4">
          <T
            k="editor.voicePreviewHint"
            defaultText="Здесь ученик запишет голос"
          />
        </p>
      )}
    </div>
  );
};
