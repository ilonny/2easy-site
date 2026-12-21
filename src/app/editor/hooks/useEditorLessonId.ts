"use client";

import { EditorContext } from "@/app/editor/context";
import { useParams, usePathname } from "next/navigation";
import {
  createElement,
  FC,
  ReactNode,
  useContext,
  useMemo,
} from "react";

/** lesson_id for answers/uploads: context override (board widget / AI) or route param */
export const useEditorLessonId = () => {
  const params = useParams();
  const pathname = usePathname();
  const { lessonIdOverride } = useContext(EditorContext);
  if (lessonIdOverride != null && lessonIdOverride !== "") {
    return lessonIdOverride;
  }
  // /board/:id — route param is the board id, not a lesson id.
  if (pathname?.startsWith("/board/") || pathname?.startsWith("/boards/")) {
    return undefined;
  }
  // /lessons/:id and /editor/:id use `id`. Marathon player is /m/:hash/lessons/:lessonId.
  return params?.id ?? params?.lessonId;
};

/**
 * Pin answers/uploads to a concrete lesson while keeping the parent EditorContext
 * (e.g. board widgets that live under /board/:id but belong to a lesson).
 */
export const EditorLessonIdProvider: FC<{
  lessonId: string | number | null | undefined;
  children: ReactNode;
}> = ({ lessonId, children }) => {
  const parent = useContext(EditorContext);
  const value = useMemo(
    () => ({
      ...parent,
      lessonIdOverride:
        lessonId === null || lessonId === undefined || lessonId === ""
          ? parent.lessonIdOverride
          : lessonId,
    }),
    [lessonId, parent],
  );
  return createElement(EditorContext.Provider, { value }, children);
};
