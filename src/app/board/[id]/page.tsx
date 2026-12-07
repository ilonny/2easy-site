"use client";

import { useCallback, useContext, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { AuthContext } from "@/auth";
import { withLogin } from "@/auth/hooks/withLogin";
import { useBoardEditorChrome } from "@/app/board/hooks/useBoardEditorChrome";
import { BoardEditorChrome } from "@/app/board/components/BoardEditorChrome";
import { BoardEditModeBanner } from "@/app/board/components/BoardEditModeBanner";
import { useBoardTimer } from "@/app/board/hooks/useBoardTimer";
import { T } from "@/i18n/T";

const BoardExercisesLayer = dynamic(
  () =>
    import("@/app/board/components/BoardExercisesLayer").then(
      (mod) => mod.BoardExercisesLayer,
    ),
  { ssr: false },
);

const BoardLeftToolbar = dynamic(
  () =>
    import("@/app/board/components/holst/BoardLeftToolbar").then(
      (mod) => mod.BoardLeftToolbar,
    ),
  { ssr: false },
);

const BoardTopBar = dynamic(
  () =>
    import("@/app/board/components/holst/BoardTopBar").then(
      (mod) => mod.BoardTopBar,
    ),
  { ssr: false },
);

export default function BoardRealtimePage() {
  withLogin();
  const params = useParams() as { id: string };
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile, authIsLoading } = useContext(AuthContext);
  const boardId = Number(params.id || 0);
  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;
  const authReady = !authIsLoading && !!profile;
  const isCatalogTeacherFlow =
    isTeacher && searchParams.get("catalog") === "1";

  const [isLessonMode, setIsLessonMode] = useState(false);
  const [boardApi, setBoardApi] = useState<ExcalidrawImperativeAPI | null>(
    null,
  );
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [exercisePlaceActive, setExercisePlaceActive] = useState(false);
  const isEditMode = isCatalogTeacherFlow && !isLessonMode;

  const { editor, isEditorReady, editorKey } =
    useBoardEditorChrome({
      boardId,
      mode: isEditMode ? "solo" : "realtime",
      enabled: boardId > 0 && authReady,
      isHost: isTeacher && !isEditMode,
      autoStartHostSession: !isCatalogTeacherFlow,
      closeSessionOnUnmount: !isCatalogTeacherFlow || isLessonMode,
      editorKeyPrefix: "board-page-editor",
    });

  const { board, loadError, leaveSession, flushSave } = editor;

  const handleClose = useCallback(() => {
    const close = async () => {
      if (isLessonMode) {
        await leaveSession();
      } else {
        await flushSave();
      }
    };

    void close().finally(() => {
      router.back();
    });
  }, [flushSave, isLessonMode, leaveSession, router]);

  const handleStartLesson = useCallback(() => {
    setIsLessonMode(true);
  }, []);

  const handleBackToEdit = useCallback(() => {
    if (isCatalogTeacherFlow && isLessonMode) {
      void leaveSession().finally(() => {
        setIsLessonMode(false);
      });
      return;
    }

    void leaveSession().finally(() => {
      router.push(`/board/${boardId}?catalog=1`);
    });
  }, [boardId, isCatalogTeacherFlow, isLessonMode, leaveSession, router]);

  const boardTimer = useBoardTimer({
    enabled: boardId > 0 && authReady,
    isTeacher,
  });

  const title = useMemo(
    () => board?.title || <T k="boards.myBoards" />,
    [board?.title],
  );

  const showBackToEdit = isCatalogTeacherFlow && isLessonMode;

  if (loadError) {
    return (
      <div className="fixed inset-0 z-[2] flex flex-col items-center justify-center gap-4 bg-[#f2f2f4] px-6 text-center">
        <p><T k="boards.loadError" /></p>
        <button type="button" onClick={handleClose}>
          <T k="common.back" defaultText="Назад" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[2] flex flex-col bg-[#f2f2f4]">
      <div className="relative flex min-h-0 flex-1 flex-col">
        {boardId ? (
          <BoardEditorChrome
            boardId={boardId}
            editorKey={editorKey}
            editor={editor}
            isEditorReady={isEditorReady}
            onApiChange={setBoardApi}
          />
        ) : null}
        <div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col"
          data-board-chrome-root=""
        >
          {isEditMode ? (
            <div className="pointer-events-auto shrink-0">
              <BoardEditModeBanner />
            </div>
          ) : null}
          <BoardTopBar
            title={title}
            api={boardApi}
            onClose={handleClose}
            isEditMode={isEditMode}
            board={board}
            onLessonStarted={handleStartLesson}
            showBackToEdit={showBackToEdit}
            onBackToEdit={handleBackToEdit}
            showParticipants={!isEditMode}
            participants={editor.participants}
            cursors={editor.cursors}
            participantsVariant={isTeacher ? "teacher" : "student"}
            timer={authReady ? boardTimer : null}
            isTeacher={isTeacher}
            lessonId={Number(board?.lesson_id || board?.anchor_lesson_id || 0)}
            boardId={boardId}
          />
          {/* Rail lives below chrome so it cannot overlap the top islands.
              Keep this wrapper non-hittable so empty space reaches the canvas. */}
          <div className="pointer-events-none relative min-h-0 flex-1">
            <BoardLeftToolbar
              api={boardApi}
              onOpenExercise={
                isTeacher ? () => setExercisePickerOpen(true) : undefined
              }
              exercisePlaceActive={exercisePlaceActive}
            />
          </div>
          {/* Inside chrome (and lesson Modal) so flyouts are not React-Aria-inert. */}
          <div
            data-board-flyout-host=""
            className="pointer-events-none absolute inset-0 z-[60]"
          />
        </div>
        <BoardExercisesLayer
          api={boardApi}
          board={board}
          isTeacher={isTeacher}
          isEditMode={isEditMode}
          participants={editor.participants}
          pickerOpen={exercisePickerOpen}
          onPickerOpenChange={setExercisePickerOpen}
          onPlaceActiveChange={setExercisePlaceActive}
        />
      </div>
    </div>
  );
}
