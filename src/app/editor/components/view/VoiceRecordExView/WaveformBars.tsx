"use client";

import { FC, useCallback, useMemo, useRef } from "react";
import { BRAND, RECORD_RED, normalizePeaksForDisplay } from "./voiceUtils";
import { WAVEFORM_BARS } from "../../editor/VoiceRecord/types";

type TProps = {
  peaks: number[];
  progress?: number;
  live?: boolean;
  onSeek?: (ratio: number) => void;
  className?: string;
  accent?: string;
};

/**
 * Progress via clip-path — bars stay full width; only the reveal window moves.
 * Fixed bar count (flex) so the wave stays crisp, not a stretched mushy blob.
 */
export const WaveformBars: FC<TProps> = ({
  peaks,
  progress = 0,
  live = false,
  onSeek,
  className = "",
  accent = BRAND,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const displayPeaks = useMemo(
    () => normalizePeaksForDisplay(peaks, WAVEFORM_BARS),
    [peaks],
  );

  const handlePointer = useCallback(
    (clientX: number) => {
      if (!onSeek || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      onSeek(ratio);
    },
    [onSeek],
  );

  const activeColor = live ? RECORD_RED : accent;
  const pct = live ? 100 : Math.min(100, Math.max(0, progress * 100));

  const renderRow = (color: string, opacity = 1) => (
    <div className="flex items-center gap-[2px] h-full w-full">
      {displayPeaks.map((peak, i) => (
        <span
          key={i}
          className="flex-1 min-w-0 rounded-full"
          style={{
            height: Math.round(10 + peak * 30),
            background: color,
            opacity,
          }}
        />
      ))}
    </div>
  );

  return (
    <div
      ref={ref}
      className={`relative h-11 w-full min-w-0 select-none ${
        onSeek ? "cursor-pointer" : ""
      } ${className}`}
      onClick={(e) => handlePointer(e.clientX)}
      role={onSeek ? "slider" : undefined}
      aria-valuenow={onSeek ? Math.round(progress * 100) : undefined}
    >
      <div className="absolute inset-0 flex items-center">{renderRow("#C8C0E8", 0.55)}</div>
      <div
        className="absolute inset-0 flex items-center"
        style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
      >
        {renderRow(activeColor, 1)}
      </div>
    </div>
  );
};
