"use client";

import { BoardCloseButton } from "@/app/board/components/BoardCloseButton";
import { BoardParticipantsList } from "@/app/board/components/BoardParticipantsList";
import { BoardStartLessonButton } from "@/app/board/components/BoardStartLessonButton";
import type { TBoard, TBoardCursor, TBoardParticipant } from "@/app/board/types";
import {
  readBoardHistoryAvailability,
  runBoardRedo,
  runBoardUndo,
} from "@/app/board/utils/boardExcalidrawActions";
import { Chat } from "@/components/Chat";
import { VideoCallTrigger } from "@/components/VideoCall";
import { LessonTimerFab } from "@/app/lessons/components/LessonTimer";
import type { TUseLessonTimer } from "@/app/lessons/mediaSync/useLessonTimer";
import { T } from "@/i18n/T";
import type {
  ExcalidrawImperativeAPI,
  NormalizedZoomValue,
} from "@excalidraw/excalidraw/types";
import { Button } from "@nextui-org/react";
import {
  FC,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { BoardMenu } from "./BoardMenu";
import { IconRedo, IconUndo } from "./BoardToolIcons";
import { BoardToolTip } from "./BoardToolTip";
import styles from "./boardHolst.module.css";

const TOOL_BTN_CLASS =
  "!h-9 !w-9 !min-w-9 !rounded-[10px] !bg-transparent !shadow-none !ring-0 text-[#3a3a48] hover:!bg-[#f1f1f6]";

type TProps = {
  title: ReactNode;
  api: ExcalidrawImperativeAPI | null;
  onClose: () => void;
  showParticipants?: boolean;
  participants?: TBoardParticipant[];
  cursors?: TBoardCursor[];
  participantsVariant?: "teacher" | "student";
  isEditMode?: boolean;
  board?: TBoard | null;
  onLessonStarted?: () => void;
  showBackToEdit?: boolean;
  onBackToEdit?: () => void;
  timer?: TUseLessonTimer | null;
  isTeacher?: boolean;
  lessonId?: number;
  studentId?: number;
  lessonSessionId?: number;
  boardId?: number;
};

export const BoardTopBar: FC<TProps> = ({
  title,
  api,
  onClose,
  showParticipants = false,
  participants = [],
  cursors = [],
  participantsVariant = "teacher",
  isEditMode = false,
  board = null,
  onLessonStarted,
  showBackToEdit = false,
  onBackToEdit,
  timer = null,
  isTeacher = false,
  lessonId = 0,
  studentId,
  lessonSessionId,
  boardId = 0,
}) => {
  const [zoomPercent, setZoomPercent] = useState(100);
  const [shareOpen, setShareOpen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const shareRef = useRef<HTMLDivElement>(null);

  const syncHistory = useCallback(() => {
    const { canUndo: nextUndo, canRedo: nextRedo } =
      readBoardHistoryAvailability();
    setCanUndo(nextUndo);
    setCanRedo(nextRedo);
  }, []);

  useEffect(() => {
    if (!api) {
      setCanUndo(false);
      setCanRedo(false);
      return;
    }
    const syncZoom = () => {
      const value = api.getAppState().zoom?.value ?? 1;
      setZoomPercent(Math.round(value * 100));
    };
    syncZoom();
    syncHistory();
    return api.onChange(() => {
      syncZoom();
      // History buttons update after Excalidraw commits the change.
      window.requestAnimationFrame(syncHistory);
    });
  }, [api, syncHistory]);

  useEffect(() => {
    if (!api) {
      return;
    }
    syncHistory();
    const undoBtn = document.querySelector('[data-testid="button-undo"]');
    const redoBtn = document.querySelector('[data-testid="button-redo"]');
    const observer = new MutationObserver(() => {
      syncHistory();
    });
    if (undoBtn) {
      observer.observe(undoBtn, {
        attributes: true,
        attributeFilter: ["disabled"],
      });
    }
    if (redoBtn) {
      observer.observe(redoBtn, {
        attributes: true,
        attributeFilter: ["disabled"],
      });
    }
    const id = window.setInterval(syncHistory, 400);
    return () => {
      observer.disconnect();
      window.clearInterval(id);
    };
  }, [api, syncHistory]);

  useEffect(() => {
    if (!shareOpen) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!shareRef.current?.contains(event.target as Node)) {
        setShareOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [shareOpen]);

  const setZoom = useCallback(
    (nextPercent: number) => {
      if (!api) {
        return;
      }
      const clamped = Math.min(3000, Math.max(10, nextPercent));
      api.updateScene({
        appState: {
          zoom: { value: (clamped / 100) as NormalizedZoomValue },
        },
      });
      setZoomPercent(clamped);
    },
    [api],
  );

  const titleText =
    typeof title === "string" ? title : board?.title || "";

  return (
    <div className={styles.topBar}>
      <div className={styles.topCluster}>
        <div className={styles.topIsland}>
          <BoardMenu api={api} onLeaveBoard={onClose} />
          <input
            className={styles.titleInput}
            value={titleText}
            readOnly
            title={titleText}
            aria-label="Название доски"
          />
          <BoardToolTip content="Отменить · Ctrl/⌘Z" placement="bottom">
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Отменить"
              disabled={!api || !canUndo}
              onClick={() => {
                runBoardUndo();
                window.requestAnimationFrame(syncHistory);
              }}
            >
              <IconUndo />
            </button>
          </BoardToolTip>
          <BoardToolTip content="Повторить · Ctrl/⌘⇧Z" placement="bottom">
            <button
              type="button"
              className={styles.iconBtn}
              aria-label="Повторить"
              disabled={!api || !canRedo}
              onClick={() => {
                runBoardRedo();
                window.requestAnimationFrame(syncHistory);
              }}
            >
              <IconRedo />
            </button>
          </BoardToolTip>
        </div>
        {isEditMode && board && onLessonStarted ? (
          <BoardStartLessonButton
            board={board}
            onLessonStarted={onLessonStarted}
            className={styles.startLessonBtn}
          />
        ) : null}
        {showBackToEdit && onBackToEdit ? (
          <Button
            color="default"
            size="sm"
            variant="flat"
            className={`shrink-0 touch-manipulation ${styles.backToEditBtn}`}
            onPress={onBackToEdit}
          >
            <T k="boards.backToEdit" />
          </Button>
        ) : null}
      </div>

      <div className={styles.topCluster}>
        <div className={styles.topIsland}>
          {timer ? (
            <span className={styles.hideOnNarrow}>
              <LessonTimerFab
                timer={timer}
                hideWhenIdle={!isTeacher && !timer.isTeacher}
                className={TOOL_BTN_CLASS}
              />
            </span>
          ) : null}
          <Chat
            lesson_id={lessonId}
            studentId={studentId}
            lessonSessionId={lessonSessionId}
            isTeacher={isTeacher || !!timer?.isTeacher}
            boardId={lessonId ? 0 : boardId}
            className={TOOL_BTN_CLASS}
            panelPlacement="fixed"
          />
          <span className={styles.hideOnNarrow}>
            <VideoCallTrigger className={TOOL_BTN_CLASS} />
          </span>
          {/* Holst: avatars live in the same top island as chat. */}
          {showParticipants ? (
            <BoardParticipantsList
              api={api}
              participants={participants}
              cursors={cursors}
              variant={participantsVariant}
            />
          ) : null}
        </div>

        <div
          className={styles.topIsland}
          style={{ position: "relative" }}
          ref={shareRef}
        >
          <BoardToolTip
            content="Поделиться"
            placement="bottom"
            isDisabled={shareOpen}
          >
            <button
              type="button"
              className={styles.shareBtn}
              aria-label="Поделиться"
              onClick={() => setShareOpen((value) => !value)}
            >
              <span className={styles.shareBtnLabel}>
                <T k="boards.share" defaultText="Поделиться" />
              </span>
              <span className={styles.shareBtnIcon} aria-hidden>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M15 8a3 3 0 1 0-2.83-4H12a3 3 0 0 0 3 4Zm0 0v8M9 16a3 3 0 1 0 2.83 4H12a3 3 0 0 0-3-4Zm0 0 6-8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </button>
          </BoardToolTip>
          {shareOpen ? (
            <div className={styles.sharePanel}>
              <p className={styles.shareTitle}>
                <T k="boards.share" defaultText="Поделиться" />
              </p>
              <p className={styles.shareHint}>
                <T
                  k="boards.shareHint"
                  defaultText="Пригласите учеников через «Начать урок» или работайте вместе в уроке. Участники доски отображаются рядом."
                />
              </p>
              {showParticipants ? (
                participants.length ? (
                  <ul className={styles.shareParticipants}>
                    {participants.map((participant) => (
                      <li key={participant.id}>{participant.username}</li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.shareHint}>
                    <T
                      k="boards.participantsButton"
                      defaultText="Участники"
                    />
                  </p>
                )
              ) : (
                <p className={styles.shareHint}>
                  <T
                    k="boards.shareSoloHint"
                    defaultText="Сейчас вы в режиме редактирования. Нажмите «Начать урок», чтобы открыть совместную работу."
                  />
                </p>
              )}
            </div>
          ) : null}
        </div>

        <div className={`${styles.topIsland} ${styles.zoomIsland}`}>
          <BoardToolTip content="Уменьшить" placement="bottom">
            <button
              type="button"
              className={styles.zoomLabel}
              aria-label="Уменьшить"
              disabled={!api}
              onClick={() => setZoom(zoomPercent - 10)}
            >
              −
            </button>
          </BoardToolTip>
          <BoardToolTip content="Сбросить масштаб (100%)" placement="bottom">
            <button
              type="button"
              className={styles.zoomLabel}
              aria-label="Сбросить масштаб"
              disabled={!api}
              onClick={() => setZoom(100)}
            >
              {zoomPercent}%
            </button>
          </BoardToolTip>
          <BoardToolTip content="Увеличить" placement="bottom">
            <button
              type="button"
              className={styles.zoomLabel}
              aria-label="Увеличить"
              disabled={!api}
              onClick={() => setZoom(zoomPercent + 10)}
            >
              +
            </button>
          </BoardToolTip>
        </div>

        <div className={styles.topIsland}>
          <BoardToolTip content="Закрыть доску" placement="bottom">
            <span className={styles.tipHost}>
              <BoardCloseButton
                variant="modal"
                className="!static !h-9 !w-9"
                onClick={onClose}
              />
            </span>
          </BoardToolTip>
        </div>
      </div>
    </div>
  );
};
