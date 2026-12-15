"use client";

import { FC, useCallback, useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@nextui-org/react";
import { getImageUrl } from "@/app/editor/helpers";
import { T } from "@/i18n/T";
import { TVoiceClip } from "../../editor/VoiceRecord/types";
import { WaveformBars } from "./WaveformBars";
import { BRAND, formatDuration } from "./voiceUtils";

type TProps = {
  clip: TVoiceClip;
  canDelete: boolean;
  onDelete: () => void;
};

export const VoiceClipRow: FC<TProps> = ({ clip, canDelete, onDelete }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playingRef = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playError, setPlayError] = useState<string | null>(null);
  const src = clip.localUrl || (clip.path ? getImageUrl(clip.path) : "");
  const isTeacher = clip.authorRole === "teacher";

  useEffect(() => {
    if (!src) return;
    const audio = new Audio();
    audio.preload = "auto";
    // Helps some browsers decode remote media; static /uploads allow anonymous GET.
    try {
      audio.crossOrigin = "anonymous";
    } catch {
      // ignore
    }
    audio.src = src;
    audioRef.current = audio;
    void audio.load();

    let raf = 0;
    const fallbackSec =
      clip.durationMs > 0 ? clip.durationMs / 1000 : 0;
    const tick = () => {
      if (!playingRef.current || !audioRef.current) return;
      const a = audioRef.current;
      const dur =
        a.duration && Number.isFinite(a.duration) && a.duration > 0
          ? a.duration
          : fallbackSec;
      if (dur > 0) {
        setProgress(Math.min(1, a.currentTime / dur));
      }
      raf = requestAnimationFrame(tick);
    };

    const onPlay = () => {
      playingRef.current = true;
      setPlaying(true);
      setPlayError(null);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const onPause = () => {
      playingRef.current = false;
      setPlaying(false);
      cancelAnimationFrame(raf);
    };
    const onEnd = () => {
      playingRef.current = false;
      setPlaying(false);
      setProgress(0);
      cancelAnimationFrame(raf);
    };
    const onMediaError = () => {
      playingRef.current = false;
      setPlaying(false);
      setPlayError("format");
      cancelAnimationFrame(raf);
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("error", onMediaError);

    return () => {
      cancelAnimationFrame(raf);
      playingRef.current = false;
      audio.pause();
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("error", onMediaError);
      audioRef.current = null;
    };
  }, [src, clip.durationMs]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    if (playingRef.current) {
      audio.pause();
      return;
    }
    setPlayError(null);
    try {
      // Fresh load if a previous attempt failed.
      if (audio.error || audio.readyState === 0) {
        audio.load();
      }
      await audio.play();
    } catch (err) {
      playingRef.current = false;
      setPlaying(false);
      const name = err && typeof err === "object" && "name" in err ? String((err as { name?: string }).name) : "";
      setPlayError(name === "NotSupportedError" || name === "NotAllowedError" ? "format" : "play");
    }
  }, [src]);

  const onSeek = useCallback(
    (ratio: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const dur =
        audio.duration && Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : clip.durationMs > 0
            ? clip.durationMs / 1000
            : 0;
      if (!dur) return;
      audio.currentTime = ratio * dur;
      setProgress(ratio);
    },
    [clip.durationMs],
  );

  return (
    <div className="flex flex-col gap-1 w-full min-w-0">
      <p
        className={`text-[11px] font-medium px-1 w-full ${
          isTeacher ? "text-[#2E7D32] text-right" : "text-[#6B63A8] text-left"
        }`}
      >
        {isTeacher ? (
          <>
            <T k="editor.voiceAuthorTeacher" defaultText="Учитель" />
            {clip.authorName ? ` · ${clip.authorName}` : ""}
          </>
        ) : (
          clip.authorName || (
            <T k="editor.voiceAuthorStudent" defaultText="Ученик" />
          )
        )}
      </p>
      <div
        className={`flex items-center gap-2.5 sm:gap-3 rounded-[22px] px-3 py-2.5 w-full min-w-0 ${
          isTeacher
            ? "bg-[#E8F5E9] rounded-tr-md"
            : "bg-[#EDE8FF] rounded-tl-md"
        }`}
      >
        <Button
          isIconOnly
          radius="full"
          size="sm"
          type="button"
          className="shrink-0 text-white w-10 h-10 min-w-10"
          style={{ background: isTeacher ? "#43A047" : BRAND }}
          onPress={() => void togglePlay()}
          aria-label={playing ? "Pause" : "Play"}
          isDisabled={!src}
        >
          {playing ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7L8 5z" />
            </svg>
          )}
        </Button>
        <div className="flex-1 min-w-0 w-full py-0.5">
          <WaveformBars
            peaks={clip.peaks?.length ? clip.peaks : Array(48).fill(0.35)}
            progress={progress}
            onSeek={src ? onSeek : undefined}
            accent={isTeacher ? "#43A047" : BRAND}
          />
        </div>
        <span className="text-xs tabular-nums text-[#5B5278] shrink-0 w-10 text-right font-medium">
          {formatDuration(clip.durationMs)}
        </span>
        {clip.uploading && <Spinner size="sm" color="primary" />}
        {canDelete && !clip.uploading && (
          <Button
            isIconOnly
            variant="light"
            size="sm"
            type="button"
            className="shrink-0 text-[#9B93B5] min-w-8 w-8 h-8"
            onPress={onDelete}
            aria-label="Delete"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v10h-2V9zm4 0h2v10h-2V9zM7 9h2v10H7V9z" />
            </svg>
          </Button>
        )}
      </div>
      {playError && (
        <p className="text-[11px] text-danger px-1">
          <T
            k="editor.voicePlayFailed"
            defaultText="Не удалось воспроизвести. Запишите клип заново (нужен формат, который слышит браузер)."
          />
        </p>
      )}
    </div>
  );
};
