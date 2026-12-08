"use client";
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useState,
} from "react";

/** Board-local exercise save: skip /ex/create and persist onto the board clone. */
export type TBoardLocalExerciseSave = (args: {
  type: string;
  data: Record<string, unknown>;
  id?: number;
}) => Promise<{ id?: number } | void>;

export type TContextValue = {
  scrollToExId: number | undefined;
  setScrollToExId: Dispatch<SetStateAction<number | undefined>>;
  lessonIdOverride?: string | number | null;
  setLessonIdOverride: Dispatch<SetStateAction<string | number | null>>;
  boardLocalExerciseSave?: TBoardLocalExerciseSave | null;
};

export const EditorContext = createContext<TContextValue>({
  scrollToExId: undefined,
  setScrollToExId: () => {},
  lessonIdOverride: null,
  setLessonIdOverride: () => {},
  boardLocalExerciseSave: null,
});

export const EditorContextProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [scrollToExId, setScrollToExId] = useState<number | undefined>();
  const [lessonIdOverride, setLessonIdOverride] = useState<
    string | number | null
  >(null);

  return (
    <EditorContext.Provider
      value={{
        scrollToExId,
        setScrollToExId,
        lessonIdOverride,
        setLessonIdOverride,
        boardLocalExerciseSave: null,
      }}
    >
      {children}
    </EditorContext.Provider>
  );
};
