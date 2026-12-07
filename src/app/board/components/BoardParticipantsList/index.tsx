"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Popover, PopoverContent, PopoverTrigger } from "@nextui-org/react";
import { FC, useCallback, useMemo, useState } from "react";
import { UserAvatar } from "@/components/UserAvatar";
import { T } from "@/i18n/T";
import { TBoardCursor, TBoardParticipant } from "../../types";
import {
  buildBoardParticipantsView,
  TBoardParticipantView,
} from "../../utils/boardParticipants";
import { getBoardCursorColor } from "../../utils/boardTeacherCursor";
import styles from "./styles.module.css";

/** Avoid importing @excalidraw/excalidraw here — it touches `navigator` at module load (breaks SSR). */
const CAPTURE_UPDATE_NEVER = "NEVER" as const;

const MAX_STACK = 3;

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  participants: TBoardParticipant[];
  cursors: TBoardCursor[];
  /** Teachers see everyone; students only see the teacher to follow. */
  variant?: "teacher" | "student";
};

const ChevronDown = () => (
  <svg
    className={styles.chevron}
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden
  >
    <path
      d="M15.25 10.75 12 14.25 8.75 10.75"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BoardParticipantsList: FC<TProps> = ({
  api,
  participants,
  cursors,
  variant = "teacher",
}) => {
  const [open, setOpen] = useState(false);

  const items = useMemo(
    () => buildBoardParticipantsView(participants, cursors),
    [participants, cursors],
  );

  const visibleItems = useMemo(() => {
    if (variant === "student") {
      const teacher = items.find((item) => !item.isStudent);
      return teacher ? [teacher] : items.slice(0, 1);
    }
    return items;
  }, [items, variant]);

  const stack = visibleItems.slice(0, MAX_STACK);
  const overflow = Math.max(0, visibleItems.length - MAX_STACK);

  const focusParticipant = useCallback(
    (participant: TBoardParticipantView) => {
      if (!api || participant.x == null || participant.y == null) {
        return;
      }

      const appState = api.getAppState();
      const zoom = appState.zoom.value;
      api.updateScene({
        appState: {
          scrollX: appState.width / 2 / zoom - participant.x,
          scrollY: appState.height / 2 / zoom - participant.y,
        },
        captureUpdate: CAPTURE_UPDATE_NEVER,
      });
      setOpen(false);
    },
    [api],
  );

  if (!api || !visibleItems.length) {
    return null;
  }

  return (
    <Popover
      placement="bottom-end"
      offset={8}
      isOpen={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger>
        <button
          type="button"
          className={styles.trigger}
          aria-label={
            variant === "student"
              ? "Участники доски"
              : `Участники · ${visibleItems.length}`
          }
          aria-expanded={open}
          aria-haspopup="menu"
        >
          <span className={styles.stack}>
            {stack.map((participant, index) => (
              <span
                key={participant.id}
                className={styles.avatar}
                style={{
                  zIndex: stack.length - index,
                  backgroundColor: participant.avatar
                    ? "transparent"
                    : getBoardCursorColor(participant.isStudent),
                }}
              >
                <UserAvatar
                  name={participant.username}
                  avatar={participant.avatar}
                  size={22}
                  style={{
                    backgroundColor: participant.avatar
                      ? undefined
                      : getBoardCursorColor(participant.isStudent),
                    color: "#fff",
                  }}
                />
              </span>
            ))}
            {overflow > 0 ? (
              <span
                className={`${styles.avatar} ${styles.more}`}
                style={{ zIndex: 0 }}
              >
                +{overflow}
              </span>
            ) : null}
          </span>
          <ChevronDown />
        </button>
      </PopoverTrigger>
      <PopoverContent className="!p-0">
        <div className={styles.panel} role="menu">
          <p className={styles.panelTitle}>
            <T k="boards.participantsButton" defaultText="Участники" />
          </p>
          {visibleItems.map((participant) => {
            const canFocus = participant.x != null && participant.y != null;
            const roleHint = participant.isStudent
              ? null
              : (
                  <span className={styles.rowHint}>
                    <T k="boards.teacher" />
                  </span>
                );
            return (
              <button
                key={participant.id}
                type="button"
                className={styles.row}
                role="menuitem"
                disabled={!canFocus}
                onClick={() => focusParticipant(participant)}
              >
                <span
                  className={styles.rowAvatar}
                  style={{
                    backgroundColor: participant.avatar
                      ? "transparent"
                      : getBoardCursorColor(participant.isStudent),
                  }}
                >
                  <UserAvatar
                    name={participant.username}
                    avatar={participant.avatar}
                    size={28}
                    style={{
                      backgroundColor: participant.avatar
                        ? undefined
                        : getBoardCursorColor(participant.isStudent),
                      color: "#fff",
                    }}
                  />
                </span>
                <span className={styles.rowMeta}>
                  <span className={styles.rowName}>{participant.username}</span>
                  {roleHint}
                  {canFocus ? (
                    <span className={styles.rowHint}>
                      {participant.isStudent ? (
                        <T
                          k="boards.followParticipant"
                          defaultText="Перейти к курсору"
                        />
                      ) : (
                        <T k="boards.followTeacher" />
                      )}
                    </span>
                  ) : (
                    <span className={styles.rowHint}>
                      <T
                        k="boards.participantIdle"
                        defaultText="Нет активной позиции"
                      />
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
};
