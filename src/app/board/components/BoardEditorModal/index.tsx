"use client";

import { TBoard } from "@/app/board/types";
import { useBoardEditorChrome } from "@/app/board/hooks/useBoardEditorChrome";
import {
  BOARD_EDITOR_MODAL_CLASS_NAMES,
} from "@/app/board/constants";
import { BoardEditorChrome } from "@/app/board/components/BoardEditorChrome";
import { BoardLeftToolbar } from "@/app/board/components/holst/BoardLeftToolbar";
import { BoardTopBar } from "@/app/board/components/holst/BoardTopBar";
import type { TUseLessonTimer } from "@/app/lessons/mediaSync/useLessonTimer";
import { T } from "@/i18n/T";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  Modal,
  ModalBody,
  ModalContent,
} from "@nextui-org/react";
import { FC, useCallback, useEffect, useState } from "react";

type TProps = {
  isOpen: boolean;
  onClose: () => void;
  board?: TBoard | null;
  mode?: "solo" | "realtime";
  isHost?: boolean;
  /** Synced lesson countdown — shown over the board while a lesson is open. */
  lessonTimer?: TUseLessonTimer | null;
  lessonId?: number;
  studentId?: number;
  lessonSessionId?: number;
  isTeacher?: boolean;
};

export const BoardEditorModal: FC<TProps> = ({
  isOpen,
  onClose,
  board,
  mode = "solo",
  isHost = false,
  lessonTimer = null,
  lessonId = 0,
  studentId,
  lessonSessionId,
  isTeacher = false,
}) => {
  const boardId = board?.id;
  const [boardApi, setBoardApi] = useState<ExcalidrawImperativeAPI | null>(
    null,
  );
  const { editor, isEditorReady, editorKey } =
    useBoardEditorChrome({
      boardId,
      mode,
      enabled: isOpen && !!boardId,
      isHost,
      editorKeyPrefix: "lesson-board-editor",
    });

  const handleClose = useCallback(async () => {
    if (editor.mode === "realtime" && isHost) {
      await editor.leaveSession();
    } else {
      await editor.flushSave();
    }
    onClose();
  }, [editor, isHost, onClose]);

  // Keep site header (z-60) from covering the board modal/toolbar/close.
  useEffect(() => {
    if (!isOpen) return;
    document.body.dataset.lessonBoardOpen = "1";
    return () => {
      delete document.body.dataset.lessonBoardOpen;
    };
  }, [isOpen]);

  return (
    <Modal
      isDismissable={false}
      hideCloseButton
      size="full"
      radius="none"
      isOpen={isOpen}
      onClose={handleClose}
      scrollBehavior="inside"
      placement="center"
      classNames={BOARD_EDITOR_MODAL_CLASS_NAMES}
    >
      <ModalContent className="flex h-full max-h-[100dvh] flex-col rounded-none bg-[#f2f2f4]">
        <ModalBody className="relative flex min-h-0 flex-1 flex-col !p-0">
          {boardId ? (
            <BoardEditorChrome
              boardId={boardId}
              editorKey={editorKey}
              editor={editor}
              isEditorReady={isEditorReady}
              onApiChange={setBoardApi}
            />
          ) : null}
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col">
            <BoardTopBar
              title={board?.title || <T k="boards.myBoards" />}
              api={boardApi}
              onClose={() => {
                void handleClose();
              }}
              showParticipants={mode === "realtime"}
              participants={editor.participants}
              cursors={editor.cursors}
              participantsVariant={isHost ? "teacher" : "student"}
              timer={lessonTimer}
              isTeacher={isTeacher}
              lessonId={lessonId}
              studentId={studentId}
              lessonSessionId={lessonSessionId}
              boardId={boardId || 0}
            />
            <div className="pointer-events-none relative min-h-0 flex-1">
              <BoardLeftToolbar api={boardApi} />
            </div>
          </div>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};
