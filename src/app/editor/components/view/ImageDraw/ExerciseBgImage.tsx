"use client";

import { FC } from "react";
import { ImageDrawSlide } from "./ImageDrawSlide";

const DEFAULT_CLASS =
  "block max-w-full h-auto max-h-[min(50vh,400px)] object-contain mx-auto";

export const IMAGE_DRAW_EDITOR_OFFSET = 10;
export const IMAGE_DRAW_SECOND_EDITOR_OFFSET = 20;
export const IMAGE_DRAW_HTML_OFFSET = 30;
export const IMAGE_DRAW_HTML_SECOND_OFFSET = 35;

type TImage = {
  dataURL?: string;
  path?: string;
};

type TProps = {
  src?: string;
  exId?: number;
  imgClass?: string;
  imageIndex?: number;
  disableDraw?: boolean;
};

export const ExerciseBgImage: FC<TProps> = ({
  src,
  exId = 0,
  imgClass = DEFAULT_CLASS,
  imageIndex = 0,
  disableDraw = false,
}) => {
  if (!src) return null;
  return (
    <div className="w-full max-w-full min-w-0">
      <ImageDrawSlide
        src={src}
        imgClass={imgClass}
        imageIndex={imageIndex}
        exId={Number(exId) || 0}
        disableDraw={disableDraw}
      />
    </div>
  );
};

export const ExerciseAttachedImages: FC<{
  images?: TImage[];
  exId?: number;
  imgClass?: string;
  indexOffset?: number;
  disableDraw?: boolean;
}> = ({
  images,
  exId = 0,
  imgClass,
  indexOffset = 0,
  disableDraw = false,
}) => {
  const list = (images || []).filter((image) => image?.dataURL || image?.path);
  if (!list.length) return null;
  return (
    <>
      {list.map((image, index) => (
        <ExerciseBgImage
          key={`${image.dataURL || image.path}-${index}`}
          src={image.dataURL || image.path}
          exId={exId}
          imgClass={imgClass}
          imageIndex={indexOffset + index}
          disableDraw={disableDraw}
        />
      ))}
    </>
  );
};
