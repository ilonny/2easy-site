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
  insertBoardExerciseAnchor,
  isBoardExerciseElement,
  readBoardExerciseData,
  retargetBoardExerciseAnchor,
  stampBoardExerciseSnapshot,
  type TBoardExSnapshot,
} from "@/app/board/utils/boardExercise";
import { EditorContextProvider } from "@/app/editor/context";
import { EditorRootModal } from "@/app/editor/components/editor/EditorRootModal";
import type { TTemplate } from "@/app/editor/components/create/ChooseTemplateModal/templates";
import { EditorContext } from "@/app/editor/context";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  FC,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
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

const EditorLessonBridge: FC<{
  lessonId: number;
  children: React.ReactNode;
}> = ({ lessonId, children }) => {
  const { setLessonIdOverride } = useContext(EditorContext);
  useEffect(() => {
    setLessonIdOverride(lessonId || null);
    return () => setLessonIdOverride(null);
  }, [lessonId, setLessonIdOverride]);
  return <>{children}</>;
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

  const [pending, setPending] = useState<TPendingEx | null>(null);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [editEx, setEditEx] = useState<TBoardExItem | null>(null);

  useEffect(() => {
    onPlaceActiveChange?.(!!pending);
  }, [onPlaceActiveChange, pending]);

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

  const armPlace = useCallback((ex: TBoardExItem, cursor?: { x: number; y: number }) => {
    const lessonId = Number(ex.lesson_id || boardLessonId || 0);
    const exId = Number(ex.id) || 0;
    if (!exId || !lessonId) {
      toast(
        "Не удалось подготовить задание для постановки на доску",
        { type: "error" },
      );
      return;
    }
    // Drop focus so rich-text toolbars / inputs don't steal the place click.
    if (typeof document !== "undefined") {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    const title = ex.title || titleFromEx(ex);
    const exSnapshot: TBoardExSnapshot | undefined = ex.type
      ? {
          type: String(ex.type),
          data: (ex.data && typeof ex.data === "object" ? ex.data : {}) as Record<
            string,
            unknown
          >,
          title,
        }
      : undefined;
    setPending({
      exId,
      lessonId,
      title,
      exType: ex.type,
      exSnapshot,
    });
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
  }, [boardLessonId]);

  /**
   * In-lesson boards: students often cannot open foreign lessons, so copy into
   * the board's lesson first. Standalone boards have no target lesson — keep the
   * exercise on its source lesson and load it via sceneLessonIds catalog.
   */
  const ensureBoardLessonExercise = useCallback(
    async (ex: TBoardExItem): Promise<TBoardExItem | null> => {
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
        nextSortCursor(),
      );
      if (!copied) {
        toast("Не удалось скопировать задание в урок доски", { type: "error" });
        return null;
      }
      await refreshLesson(boardLessonId);
      toast("Задание скопировано в этот урок — так его увидят ученики", {
        type: "info",
      });
      return copied;
    },
    [boardLessonId, nextSortCursor, refreshLesson],
  );

  const handlePickExisting = useCallback(
    async (ex: TBoardExItem) => {
      if (pickBusy) return;
      setPickBusy(true);
      try {
        const ready = await ensureBoardLessonExercise(ex);
        if (!ready) return;
        armPlace(ready);
      } catch (error) {
        console.error(error);
        toast("Не удалось подготовить задание для доски", { type: "error" });
      } finally {
        setPickBusy(false);
      }
    },
    [armPlace, ensureBoardLessonExercise, pickBusy],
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
    if (!pending || !api) return;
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
      insertBoardExerciseAnchor(api, {
        exId: pending.exId,
        lessonId: pending.lessonId,
        title: pending.title,
        exType: pending.exType,
        exSnapshot: pending.exSnapshot,
        at: point,
      });
      setPending(null);
      setGhostPos(null);
      toast("Задание поставлено на доску", { type: "success", autoClose: 1800 });
      void refreshLesson(pending.lessonId);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPending(null);
        setGhostPos(null);
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [api, pending, refreshLesson]);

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
      armPlace({
        id: resolvedId,
        type: found?.type || "free-input-form",
        lesson_id: targetLessonId || found?.lesson_id,
        data: found?.data || {},
        title:
          found?.title ||
          titleFromEx(found || { type: "free-input-form" }),
      });
    },
    [armPlace, boardLessonId, byId, fetchLessonList, refreshLesson],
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
        onEditExercise={(ex) => setEditEx(ex)}
        onPinAnswer={undefined}
        onRepairForeign={
          isTeacher && canEditContent ? handleRepairForeign : undefined
        }
        repairBusy={pickBusy}
        placeActive={!!pending}
        onLessonIdsChange={setSceneLessonIds}
      />

      {pending ? (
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
              Кликните на доску, чтобы поставить «
              {(pending.title || "задание").slice(0, 42)}»
              <span style={{ fontWeight: 500, opacity: 0.85 }}>
                {" "}
                · Esc — отмена
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setPending(null);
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
            payload={{ kind: "exercise", title: pending.title }}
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
        onPickExisting={(ex) => {
          void handlePickExisting(ex);
        }}
        onCreated={handleCreated}
      />

      {editEx ? (
        <EditorLessonBridge lessonId={Number(editEx.lesson_id || boardLessonId)}>
          <EditorRootModal
            isVisible={!!editEx}
            setIsVisible={(visible) => {
              if (!visible) setEditEx(null);
            }}
            type={editEx.type as TTemplate["type"]}
            chosenExToEdit={editEx}
            lastSortIndex={Number(editEx.sortIndex || 0)}
            onSuccess={() => {
              const lessonId = Number(editEx.lesson_id || boardLessonId);
              void refreshLesson(lessonId);
              setEditEx(null);
            }}
          />
        </EditorLessonBridge>
      ) : null}
    </EditorContextProvider>
  );
};
