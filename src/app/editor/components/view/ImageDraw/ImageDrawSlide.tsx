"use client";

import { FC, useContext } from "react";
import { AuthContext } from "@/auth";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { ImageDrawOverlay } from "./ImageDrawOverlay";
import { useImageDrawSession } from "./sessionContext";
import { useImageDrawLayer } from "./useImageDrawLayer";

type TProps = {
  src: string;
  imgClass: string;
  imageIndex: number;
  exId: number;
  activeStudentId?: number;
  disableDraw?: boolean;
  gallerySrcs?: string[];
  galleryIndex?: number;
};

export const ImageDrawSlide: FC<TProps> = ({
  src,
  imgClass,
  imageIndex,
  exId,
  activeStudentId,
  disableDraw = false,
  gallerySrcs,
  galleryIndex,
}) => {
  const { profile } = useContext(AuthContext);
  const lessonId = Number(useEditorLessonId() || 0);
  const { sessionId, isHomework, activeStudentId: sessionStudentId } =
    useImageDrawSession();
  const resolvedStudentId = activeStudentId || sessionStudentId;
  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;
  const studentId = Number(profile?.studentId || 0) || undefined;
  const live = !disableDraw && !isHomework && sessionId > 0 && !!exId;
  const homework =
    !disableDraw &&
    isHomework &&
    !!exId &&
    (!!studentId || (isTeacher && !!resolvedStudentId));
  const canDraw =
    !disableDraw &&
    !!src &&
    !!exId &&
    (live ? isTeacher : homework);
  const author = studentId ? `s:${studentId}` : `u:${Number(profile?.id) || 0}`;
  const draw = useImageDrawLayer({
    lessonId,
    exId,
    imageIndex,
    sessionId,
    live,
    homework,
    canDraw,
    isTeacher,
    studentId,
    activeStudentId: resolvedStudentId,
  });

  if (!src) return null;

  return (
    <ImageDrawOverlay
      src={src}
      imgClass={imgClass}
      state={draw.state}
      canDraw={canDraw}
      author={author}
      onUpsert={draw.onUpsert}
      onDelete={draw.onDelete}
      onClear={draw.onClear}
      onUndo={draw.onUndo}
      gallerySrcs={gallerySrcs}
      galleryIndex={galleryIndex ?? imageIndex}
    />
  );
};
