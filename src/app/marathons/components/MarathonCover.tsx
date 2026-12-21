"use client";

import Bg from "@/assets/images/create_lesson_bg_card.png";
import { getImageUrl } from "@/app/editor/helpers";
import { marathonCoverOf } from "../lib/settings";
import type { TMarathon } from "../lib/types";

type TProps = {
  marathon?: TMarathon | null;
  src?: string | null;
  alt?: string;
  className?: string;
};

export const marathonCoverSrc = (
  marathon?: TMarathon | null,
  src?: string | null,
) => {
  const path = String(src || marathonCoverOf(marathon) || "").trim();
  return path ? getImageUrl(path) : Bg.src;
};

export const MarathonCover = ({
  marathon,
  src,
  alt = "",
  className,
}: TProps) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={marathonCoverSrc(marathon, src)}
    alt={alt}
    className={className}
    onError={(event) => {
      if (event.currentTarget.src !== Bg.src) {
        event.currentTarget.src = Bg.src;
      }
    }}
  />
);
