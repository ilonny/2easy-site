"use client";

import { FC, useMemo } from "react";
import { ExerciseBgImage } from "./ExerciseBgImage";

const IMG_RE = /<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;

type TPart =
  | { type: "html"; html: string }
  | { type: "img"; src: string; index: number };

const splitHtmlImages = (html: string, indexOffset: number): TPart[] => {
  const parts: TPart[] = [];
  let last = 0;
  let imageCount = 0;
  const re = new RegExp(IMG_RE);
  let match = re.exec(html);
  while (match) {
    if (match.index > last) {
      parts.push({ type: "html", html: html.slice(last, match.index) });
    }
    parts.push({
      type: "img",
      src: match[1],
      index: indexOffset + imageCount,
    });
    imageCount += 1;
    last = match.index + match[0].length;
    match = re.exec(html);
  }
  if (last < html.length) {
    parts.push({ type: "html", html: html.slice(last) });
  }
  return parts;
};

export const HtmlDrawableContent: FC<{
  html?: string;
  className?: string;
  exId?: number;
  indexOffset?: number;
  disableDraw?: boolean;
}> = ({
  html = "",
  className,
  exId = 0,
  indexOffset = 30,
  disableDraw = false,
}) => {
  const parts = useMemo(
    () => splitHtmlImages(String(html || ""), indexOffset),
    [html, indexOffset],
  );
  if (!html) return null;
  if (!parts.some((part) => part.type === "img")) {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return (
    <div className={className}>
      {parts.map((part, index) =>
        part.type === "html" ? (
          <div
            key={`html-${index}`}
            dangerouslySetInnerHTML={{ __html: part.html }}
          />
        ) : (
          <ExerciseBgImage
            key={`img-${part.index}-${part.src}`}
            src={part.src}
            exId={exId}
            imageIndex={part.index}
            disableDraw={disableDraw}
            imgClass="mb-4 w-full max-w-full h-auto object-contain"
          />
        ),
      )}
    </div>
  );
};
