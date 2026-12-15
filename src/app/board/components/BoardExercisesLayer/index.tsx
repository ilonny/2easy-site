"use client";

import { AuthContext } from "@/auth";
import { copyExerciseToLesson } from "@/app/board/api/copyExerciseToLesson";
import { BoardExerciseOverlay } from "@/app/board/components/BoardExerciseOverlay";
import { BoardExercisePicker } from "@/app/board/components/BoardExercisePicker";
import { BoardPlaceGhost } from "@/app/board/components/holst/BoardPlaceGhost";
import {
  titleFromEx,
  useBoardExerciseCatalog,
  type TBoardExItem,
} from "@/app/board/hooks/useBoardExerciseCatalog";
import type { TBoard, TBoardParticipant } from "@/app/board/types";
import { clientToSceneCoords } from "@/app/board/utils/boardExcalidrawCoords";
import {
  BOARD_EXERCISE_HEIGHT,
  BOARD_EXERCISE_WIDTH,
  flattenBoardExForEditor,
  insertBoardExerciseAnchor,
  isBoardExerciseElement,
  readBoardExerciseData,
  retargetBoardExerciseAnchor,
  stampBoardExerciseSnapshot,
  writeBoardExerciseSnapshot,
  type TBoardExSnapshot,
} from "@/app/board/utils/boardExercise";
import {
  EditorContext,
  EditorContextProvider,
  type TBoardLocalExerciseSave,
} from "@/app/editor/context";
import { EditorRootModal } from "@/app/editor/components/editor/EditorRootModal";
import type { TTemplate } from "@/app/editor/components/create/ChooseTemplateModal/templates";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  FC,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "react-toastify";

type TPendingEx = {
  exId: number;
  lessonId: number;
  title?: string;
  exType?: string;
  exSnapshot?: TBoardExSnapshot;
};

type TStudentOption = {
  id: number;
  name: string;
};

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  board: TBoard | null | undefined;
  isTeacher: boolean;
  isEditMode?: boolean;
  participants?: TBoardParticipant[];
  /** Lesson roster with display names (preferred over «Ученик N»). */
  knownStudents?: TStudentOption[];
  pickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
  onPlaceActiveChange?: (active: boolean) => void;
};

type TEditTarget = {
  elementId: string;
  mode: "lesson" | "boardLocal";
  type: string;
  lessonId: number;
  chosen: Record<string, unknown>;
  sortIndex: number;
};

const EditorLessonBridge: FC<{
  lessonId: number;
  boardLocalSave?: TBoardLocalExerciseSave | null;
  children: ReactNode;
}> = ({ lessonId, boardLocalSave = null, children }) => {
  const parent = useContext(EditorContext);
  const value = useMemo(
    () => ({
      ...parent,
      lessonIdOverride: lessonId || parent.lessonIdOverride || null,
      boardLocalExerciseSave: boardLocalSave,
    }),
    [boardLocalSave, lessonId, parent],
  );
  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  );
};

export const BoardExercisesLayer: FC<TProps> = ({
  api,
  board,
  isTeacher,
  isEditMode = false,
  participants = [],
  knownStudents = [],
  pickerOpen,
  onPickerOpenChange,
  onPlaceActiveChange,
}) => {
  const { profile } = useContext(AuthContext);
  const boardLessonId = Number(
    board?.lesson_id || board?.anchor_lesson_id || 0,
  );
  const [sceneLessonIds, setSceneLessonIds] = useState<number[]>([]);
  const catalogLessonIds = useMemo(() => {
    const ids = [...sceneLessonIds];
    if (boardLessonId) ids.push(boardLessonId);
    return ids;
  }, [boardLessonId, sceneLessonIds]);

  const { byId, primaryList, loading, fetchLessonList, refreshLesson } =
    useBoardExerciseCatalog(catalogLessonIds, boardLessonId);

  const scopeStudentId = Number(board?.scope_student_id || 0);
  const isIndividualBoard =
    board?.scope === "individual" || scopeStudentId > 0;

  const studentOptions = useMemo(() => {
    if (!isTeacher) {
      const sid = Number(profile?.studentId || profile?.id || 0);
      return sid
        ? [{ id: sid, name: profile?.name || "Я" }]
        : [];
    }
    const byStudentId = new Map<number, string>();
    const roster = String(board?.student_ids || "")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter(Boolean);
    for (const id of roster) {
      byStudentId.set(id, `Ученик ${id}`);
    }
    if (scopeStudentId) byStudentId.set(scopeStudentId, `Ученик ${scopeStudentId}`);
    for (const known of knownStudents) {
      const id = Number(known.id);
      if (id > 0 && known.name) byStudentId.set(id, known.name);
    }
    for (const participant of participants.filter((p) => p.isStudent)) {
      const id = Number(participant.id);
      if (id > 0) {
        byStudentId.set(id, participant.username || `Ученик ${id}`);
      }
    }
    let options = Array.from(byStudentId.entries()).map(([id, name]) => ({
      id,
      name,
    }));
    // Individual boards are per-student rooms — don't mix other students'
    // answers into this chrome selector (switch student on the lesson page).
    if (isIndividualBoard && scopeStudentId > 0) {
      const scoped = options.find((s) => s.id === scopeStudentId);
      if (scoped) options = [scoped];
    }
    return options;
  }, [
    board?.student_ids,
    isIndividualBoard,
    isTeacher,
    knownStudents,
    participants,
    profile?.id,
    profile?.name,
    profile?.studentId,
    scopeStudentId,
  ]);

  const [activeStudentId, setActiveStudentId] = useState(0);
  useEffect(() => {
    if (
      scopeStudentId > 0 &&
      studentOptions.some((student) => student.id === scopeStudentId)
    ) {
      if (activeStudentId !== scopeStudentId) {
        setActiveStudentId(scopeStudentId);
      }
      return;
    }
    if (activeStudentId) return;
    if (studentOptions[0]?.id) {
      setActiveStudentId(studentOptions[0].id);
    }
  }, [activeStudentId, scopeStudentId, studentOptions]);

  const [pendingQueue, setPendingQueue] = useState<TPendingEx[]>([]);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [editTarget, setEditTarget] = useState<TEditTarget | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const placeActive = pendingQueue.length > 0;

  useEffect(() => {
    onPlaceActiveChange?.(placeActive);
  }, [onPlaceActiveChange, placeActive]);

  // Keep the picker in sync with newly created lesson exercises.
  useEffect(() => {
    if (!pickerOpen || !boardLessonId) return;
    void refreshLesson(boardLessonId);
  }, [boardLessonId, pickerOpen, refreshLesson]);

  // Teachers with catalog access stamp a render snapshot onto anchors that
  // lack one — peers (students) often cannot /ex/list foreign lessons.
  useEffect(() => {
    if (!api || !isTeacher) return;
    for (const element of api.getSceneElements()) {
      if (!isBoardExerciseElement(element)) continue;
      const data = readBoardExerciseData(element);
      if (!data?.exId || data.exSnapshot?.type) continue;
      const ex = byId[data.exId];
      if (!ex?.type) continue;
      stampBoardExerciseSnapshot(api, element.id, {
        type: String(ex.type),
        data: (ex.data && typeof ex.data === "object" ? ex.data : {}) as Record<
          string,
          unknown
        >,
        title: ex.title || titleFromEx(ex) || data.title,
      });
    }
  }, [api, byId, isTeacher]);

  // When peers place/copy a new exercise onto the board, local catalog may lag —
  // refresh any lesson that has an anchor we don't have in byId yet.
  const refreshingLessonsRef = useRef<Set<number>>(new Set());
  useEffect(() => {
    if (!api) return;
    let timer = 0;
    const scan = () => {
      const needed = new Set<number>();
      for (const element of api.getSceneElements()) {
        if (!isBoardExerciseElement(element)) continue;
        const data = readBoardExerciseData(element);
        if (!data?.exId || !data.lessonId) continue;
        if (!byId[data.exId] && !data.exSnapshot?.type) needed.add(data.lessonId);
      }
      for (const lessonId of needed) {
        if (refreshingLessonsRef.current.has(lessonId)) continue;
        refreshingLessonsRef.current.add(lessonId);
        void refreshLesson(lessonId).finally(() => {
          refreshingLessonsRef.current.delete(lessonId);
        });
      }
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(scan, 250);
    };
    scan();
    const unsubscribe = api.onChange(schedule);
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [api, byId, refreshLesson]);

  const [pickBusy, setPickBusy] = useState(false);

  const nextSortCursor = useCallback(() => {
    let max = 0;
    for (const ex of primaryList) {
      const sort = Number(ex.sortIndex || 0);
      if (sort > max) max = sort;
    }
    return max;
  }, [primaryList]);

  const toPendingEx = useCallback(
    (ex: TBoardExItem): TPendingEx | null => {
      const lessonId = Number(ex.lesson_id || boardLessonId || 0);
      const exId = Number(ex.id) || 0;
      if (!exId || !lessonId) return null;
      const title = ex.title || titleFromEx(ex);
      const exSnapshot: TBoardExSnapshot | undefined = ex.type
        ? {
            type: String(ex.type),
            data: (ex.data && typeof ex.data === "object"
              ? ex.data
              : {}) as Record<string, unknown>,
            title,
          }
        : undefined;
      return {
        exId,
        lessonId,
        title,
        exType: ex.type,
        exSnapshot,
      };
    },
    [boardLessonId],
  );

  const armPlaceQueue = useCallback(
    (items: TPendingEx[], cursor?: { x: number; y: number }) => {
      if (!items.length) return;
      // Drop focus so rich-text toolbars / inputs don't steal the place click.
      if (typeof document !== "undefined") {
        (document.activeElement as HTMLElement | null)?.blur?.();
      }
      setPendingQueue(items);
      // Seed ghost immediately so place mode feels responsive even before move.
      if (cursor) {
        setGhostPos(cursor);
      } else if (typeof window !== "undefined") {
        setGhostPos({
          x: Math.round(window.innerWidth / 2),
          y: Math.round(window.innerHeight / 2),
        });
      } else {
        setGhostPos(null);
      }
    },
    [],
  );

  /**
   * In-lesson boards: students often cannot open foreign lessons, so copy into
   * the board's lesson first. Standalone boards have no target lesson — keep the
   * exercise on its source lesson and load it via sceneLessonIds catalog.
   */
  const ensureBoardLessonExercise = useCallback(
    async (
      ex: TBoardExItem,
      sortCursor?: number,
      options?: { quiet?: boolean },
    ): Promise<TBoardExItem | null> => {
      const sourceLessonId = Number(ex.lesson_id || 0);
      if (!boardLessonId) {
        if (!sourceLessonId) {
          toast("Выберите урок с заданием — у доски нет привязанного урока", {
            type: "warning",
          });
          return null;
        }
        return { ...ex, lesson_id: sourceLessonId };
      }
      if (!sourceLessonId || sourceLessonId === boardLessonId) {
        return { ...ex, lesson_id: boardLessonId };
      }
      const copied = await copyExerciseToLesson(
        ex,
        boardLessonId,
        sortCursor ?? nextSortCursor(),
      );
      if (!copied) {
        toast("Не удалось скопировать задание в урок доски", { type: "error" });
        return null;
      }
      await refreshLesson(boardLessonId);
      if (!options?.quiet) {
        toast("Задание скопировано в этот урок — так его увидят ученики", {
          type: "info",
        });
      }
      return copied;
    },
    [boardLessonId, nextSortCursor, refreshLesson],
  );

  const handlePickMany = useCallback(
    async (exList: TBoardExItem[]) => {
      if (pickBusy || !exList.length) return;
      setPickBusy(true);
      try {
        const readyList: TPendingEx[] = [];
        let sortCursor = nextSortCursor();
        let copiedCount = 0;
        for (const ex of exList) {
          const sourceLessonId = Number(ex.lesson_id || 0);
          const needsCopy =
            !!boardLessonId &&
            !!sourceLessonId &&
            sourceLessonId !== boardLessonId;
          const ready = await ensureBoardLessonExercise(
            ex,
            needsCopy ? sortCursor : undefined,
            { quiet: true },
          );
          if (!ready) continue;
          if (needsCopy) {
            copiedCount += 1;
            sortCursor =
              Math.max(sortCursor, Number(ready.sortIndex || 0) || 0) + 1;
          }
          const pending = toPendingEx(ready);
          if (pending) readyList.push(pending);
        }
        if (!readyList.length) {
          toast("Не удалось подготовить задания для доски", { type: "error" });
          return;
        }
        if (copiedCount > 0) {
          toast(
            copiedCount === 1
              ? "Задание скопировано в этот урок — так его увидят ученики"
              : `Скопировано ${copiedCount} заданий в этот урок — так их увидят ученики`,
            { type: "info" },
          );
        }
        armPlaceQueue(readyList);
      } catch (error) {
        console.error(error);
        toast("Не удалось подготовить задания для доски", { type: "error" });
      } finally {
        setPickBusy(false);
      }
    },
    [
      armPlaceQueue,
      boardLessonId,
      ensureBoardLessonExercise,
      nextSortCursor,
      pickBusy,
      toPendingEx,
    ],
  );

  const handleEditExercise = useCallback(
    async (args: { ex: TBoardExItem; elementId: string }) => {
      if (!api || editBusy) return;
      const element = api
        .getSceneElements()
        .find((el) => el.id === args.elementId && isBoardExerciseElement(el));
      const anchor = element ? readBoardExerciseData(element) : null;
      const widgetLessonId = Number(
        args.ex.lesson_id || anchor?.lessonId || 0,
      );
      const catalogOrArg = byId[Number(args.ex.id)] || args.ex;
      const dataFromSnap = anchor?.exSnapshot?.data;
      const dataFromEx =
        catalogOrArg.data &&
        typeof catalogOrArg.data === "object" &&
        Object.keys(catalogOrArg.data).length > 0
          ? catalogOrArg.data
          : null;
      const merged: TBoardExItem = {
        id: Number(catalogOrArg.id || args.ex.id || anchor?.exId || 0),
        type: String(
          catalogOrArg.type ||
            args.ex.type ||
            anchor?.exType ||
            anchor?.exSnapshot?.type ||
            "",
        ),
        lesson_id: widgetLessonId,
        data: (dataFromEx || dataFromSnap || {}) as Record<string, unknown>,
        title:
          catalogOrArg.title ||
          args.ex.title ||
          anchor?.title ||
          anchor?.exSnapshot?.title,
        sortIndex: catalogOrArg.sortIndex,
      };
      if (!merged.type) {
        toast("Не удалось загрузить данные задания", { type: "error" });
        return;
      }

      const owns =
        boardLessonId > 0 && widgetLessonId > 0 && widgetLessonId === boardLessonId;

      // Own lesson exercise → edit via API (and refresh board snapshot after).
      if (owns) {
        setEditTarget({
          elementId: args.elementId,
          mode: "lesson",
          type: merged.type,
          lessonId: boardLessonId,
          chosen: flattenBoardExForEditor(merged),
          sortIndex: Number(merged.sortIndex || 0),
        });
        return;
      }

      // Foreign exercise on a lesson board → copy into board lesson first so
      // the 2easy/source original stays untouched.
      if (boardLessonId > 0) {
        setEditBusy(true);
        try {
          const copied = await ensureBoardLessonExercise(merged);
          if (!copied) return;
          const snap: TBoardExSnapshot = {
            type: String(copied.type || merged.type),
            data: (copied.data && typeof copied.data === "object"
              ? copied.data
              : merged.data || {}) as Record<string, unknown>,
            title: copied.title || merged.title,
          };
          retargetBoardExerciseAnchor(api, args.elementId, {
            exId: copied.id,
            lessonId: boardLessonId,
            title: snap.title,
            exType: copied.type || merged.type,
            exSnapshot: snap,
          });
          setEditTarget({
            elementId: args.elementId,
            mode: "lesson",
            type: String(copied.type || merged.type),
            lessonId: boardLessonId,
            chosen: flattenBoardExForEditor({ ...copied, data: snap.data }),
            sortIndex: Number(copied.sortIndex || 0),
          });
        } catch (error) {
          console.error(error);
          toast("Не удалось подготовить копию задания для доски", {
            type: "error",
          });
        } finally {
          setEditBusy(false);
        }
        return;
      }

      // Standalone board (no lesson) → edit board-local snapshot only.
      setEditTarget({
        elementId: args.elementId,
        mode: "boardLocal",
        type: merged.type,
        lessonId: widgetLessonId,
        // Keep id so editor forms don't wipe defaults (!data?.id → stub).
        chosen: flattenBoardExForEditor(merged),
        sortIndex: 0,
      });
    },
    [api, boardLessonId, byId, editBusy, ensureBoardLessonExercise],
  );

  const boardLocalSave = useCallback<TBoardLocalExerciseSave>(
    async ({ type, data }) => {
      if (!api || !editTarget || editTarget.mode !== "boardLocal") return;
      const title =
        typeof data.title === "string"
          ? data.title
          : typeof editTarget.chosen.title === "string"
            ? editTarget.chosen.title
            : undefined;
      writeBoardExerciseSnapshot(api, editTarget.elementId, {
        type: type || editTarget.type,
        data,
        title,
      });
      toast("Изменения сохранены", {
        type: "success",
        autoClose: 1800,
      });
      return { id: Number(editTarget.chosen.id || 0) || 0 };
    },
    [api, editTarget],
  );

  const handleRepairForeign = useCallback(
    async (args: {
      elementId: string;
      exId: number;
      lessonId: number;
      title?: string;
      exType?: string;
    }) => {
      if (!api || !boardLessonId || pickBusy) return;
      if (args.lessonId === boardLessonId) return;
      const source = byId[args.exId] || {
        id: args.exId,
        type: args.exType || "",
        lesson_id: args.lessonId,
        data: {},
        title: args.title,
      };
      setPickBusy(true);
      try {
        const copied = await ensureBoardLessonExercise(source);
        if (!copied) return;
        retargetBoardExerciseAnchor(api, args.elementId, {
          exId: copied.id,
          lessonId: boardLessonId,
          title: copied.title || args.title,
          exType: copied.type || args.exType,
        });
      } catch (error) {
        console.error(error);
        toast("Не удалось сделать задание доступным ученикам", {
          type: "error",
        });
      } finally {
        setPickBusy(false);
      }
    },
    [api, boardLessonId, byId, ensureBoardLessonExercise, pickBusy],
  );

  useEffect(() => {
    if (!pendingQueue.length || !api) return;
    const queue = pendingQueue;
    const cols = 3;
    const gapX = BOARD_EXERCISE_WIDTH + 24;
    const gapY = BOARD_EXERCISE_HEIGHT + 24;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (target.closest?.("[data-board-flyout-portal]")) return;
      if (target.closest?.("[data-board-place-banner]")) return;
      if (target.closest?.("[class*='leftRail']")) return;
      if (target.closest?.("[class*='topBar']")) return;
      // While placing, accept clicks even over existing widgets — otherwise a
      // crowded board makes it hard to drop a new one.
      event.preventDefault();
      event.stopPropagation();
      const point = clientToSceneCoords(api, event.clientX, event.clientY);
      const lessonIds = new Set<number>();
      queue.forEach((item, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        insertBoardExerciseAnchor(api, {
          exId: item.exId,
          lessonId: item.lessonId,
          title: item.title,
          exType: item.exType,
          exSnapshot: item.exSnapshot,
          at: {
            x: point.x + col * gapX,
            y: point.y + row * gapY,
          },
        });
        if (item.lessonId) lessonIds.add(item.lessonId);
      });
      setPendingQueue([]);
      setGhostPos(null);
      toast(
        queue.length === 1
          ? "Задание поставлено на доску"
          : `Поставлено ${queue.length} заданий`,
        { type: "success", autoClose: 1800 },
      );
      Array.from(lessonIds).forEach((lessonId) => {
        void refreshLesson(lessonId);
      });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPendingQueue([]);
        setGhostPos(null);
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [api, pendingQueue, refreshLesson]);

  const handleCreated = useCallback(
    async (exId: number, lessonId: number) => {
      const targetLessonId = Number(lessonId || boardLessonId || 0);
      let resolvedId = Number(exId) || 0;
      let found: TBoardExItem | undefined = resolvedId
        ? byId[resolvedId]
        : undefined;
      try {
        if (targetLessonId) {
          await refreshLesson(targetLessonId);
          const freshList = await fetchLessonList(targetLessonId);
          if (Array.isArray(freshList)) {
            if (resolvedId) {
              found =
                freshList.find((ex) => Number(ex.id) === resolvedId) || found;
            } else if (freshList.length) {
              found = [...freshList].sort(
                (a, b) => Number(b.id) - Number(a.id),
              )[0];
              resolvedId = Number(found?.id) || 0;
            }
          }
        }
      } catch (error) {
        console.error(error);
      }
      if (!resolvedId) {
        toast(
          "Задание создано, но не удалось поставить на доску. Выберите его из списка урока.",
          { type: "warning" },
        );
        return;
      }
      // Always arm place even if catalog refresh fails — we already have exId.
      const pending = toPendingEx({
        id: resolvedId,
        type: found?.type || "free-input-form",
        lesson_id: targetLessonId || found?.lesson_id,
        data: found?.data || {},
        title:
          found?.title ||
          titleFromEx(found || { type: "free-input-form" }),
      });
      if (!pending) {
        toast(
          "Не удалось подготовить задание для постановки на доску",
          { type: "error" },
        );
        return;
      }
      armPlaceQueue([pending]);
    },
    [
      armPlaceQueue,
      boardLessonId,
      byId,
      fetchLessonList,
      refreshLesson,
      toPendingEx,
    ],
  );

  // Teachers can edit widget content on lesson boards and standalone boards
  // (standalone has no boardLessonId; exercises stay on their source lessons).
  const canEditContent = isTeacher;

  return (
    <EditorContextProvider>
      <BoardExerciseOverlay
        api={api}
        exercisesById={byId}
        boardLessonId={boardLessonId}
        activeStudentId={activeStudentId}
        isTeacher={isTeacher}
        canEditContent={canEditContent}
        students={studentOptions}
        onActiveStudentChange={setActiveStudentId}
        onEditExercise={(payload) => {
          void handleEditExercise(payload);
        }}
        onPinAnswer={undefined}
        onRepairForeign={
          isTeacher && canEditContent ? handleRepairForeign : undefined
        }
        repairBusy={pickBusy || editBusy}
        placeActive={placeActive}
        onLessonIdsChange={setSceneLessonIds}
      />

      {placeActive ? (
        <>
          <div
            role="status"
            data-board-place-banner
            style={{
              position: "fixed",
              left: "50%",
              top: 72,
              transform: "translateX(-50%)",
              zIndex: 230,
              pointerEvents: "auto",
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 10px 8px 14px",
              borderRadius: 999,
              background: "rgba(47, 36, 120, 0.92)",
              color: "#fff",
              fontSize: 13,
              fontWeight: 600,
              boxShadow: "0 8px 24px rgba(16,24,40,0.18)",
              maxWidth: "min(92vw, 480px)",
              textAlign: "left",
            }}
          >
            <span style={{ flex: "1 1 auto", minWidth: 0 }}>
              {pendingQueue.length === 1 ? (
                <>
                  Кликните на доску, чтобы поставить «
                  {(pendingQueue[0]?.title || "задание").slice(0, 42)}»
                </>
              ) : (
                <>
                  Кликните на доску, чтобы поставить {pendingQueue.length}{" "}
                  заданий
                </>
              )}
              <span style={{ fontWeight: 500, opacity: 0.85 }}>
                {" "}
                · Esc — отмена
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setPendingQueue([]);
                setGhostPos(null);
              }}
              style={{
                flex: "0 0 auto",
                height: 28,
                padding: "0 10px",
                border: "none",
                borderRadius: 999,
                background: "rgba(255,255,255,0.18)",
                color: "#fff",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Отмена
            </button>
          </div>
          <BoardPlaceGhost
            payload={{
              kind: "exercise",
              title:
                pendingQueue.length === 1
                  ? pendingQueue[0]?.title
                  : `${pendingQueue.length} заданий`,
            }}
            initialPos={ghostPos}
          />
        </>
      ) : null}

      <BoardExercisePicker
        isOpen={pickerOpen}
        onClose={() => onPickerOpenChange(false)}
        boardLessonId={boardLessonId}
        primaryList={primaryList}
        primaryLoading={loading}
        fetchLessonList={fetchLessonList}
        onPickMany={(exList) => {
          void handlePickMany(exList);
        }}
        onCreated={handleCreated}
      />

      {editTarget ? (
        <EditorLessonBridge
          lessonId={Number(editTarget.lessonId || boardLessonId)}
          boardLocalSave={
            editTarget.mode === "boardLocal" ? boardLocalSave : null
          }
        >
          <EditorRootModal
            isVisible={!!editTarget}
            setIsVisible={(visible) => {
              if (!visible) setEditTarget(null);
            }}
            type={editTarget.type as TTemplate["type"]}
            chosenExToEdit={editTarget.chosen}
            lastSortIndex={Number(editTarget.sortIndex || 0)}
            onSuccess={() => {
              const target = editTarget;
              setEditTarget(null);
              if (!target || !api) return;
              if (target.mode !== "lesson") return;
              const exId = Number(target.chosen.id || 0);
              const lessonId = Number(target.lessonId || boardLessonId);
              void (async () => {
                if (lessonId) await refreshLesson(lessonId);
                const list = lessonId
                  ? await fetchLessonList(lessonId)
                  : null;
                const live =
                  (list || []).find((item) => Number(item.id) === exId) ||
                  byId[exId];
                if (live?.type) {
                  writeBoardExerciseSnapshot(api, target.elementId, {
                    type: String(live.type),
                    data: (live.data || {}) as Record<string, unknown>,
                    title: live.title || titleFromEx(live),
                  });
                }
              })();
            }}
          />
        </EditorLessonBridge>
      ) : null}
    </EditorContextProvider>
  );
};
