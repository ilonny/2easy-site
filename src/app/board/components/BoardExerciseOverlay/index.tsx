"use client";

import {
  CaptureUpdateAction,
  mutateElement,
  sceneCoordsToViewportCoords,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawImperativeAPI,
  NormalizedZoomValue,
} from "@excalidraw/excalidraw/types";
import { ExViewer } from "@/app/editor/components/view/ExList";
import { EditorLessonIdProvider } from "@/app/editor/hooks/useEditorLessonId";
import { clientToSceneCoords } from "@/app/board/utils/boardExcalidrawCoords";
import {
  isBoardAnswerPinElement,
  isBoardExerciseElement,
  readBoardAnswerPinData,
  readBoardExerciseData,
  type TBoardExSnapshot,
} from "@/app/board/utils/boardExercise";
import {
  titleFromEx,
  type TBoardExItem,
} from "@/app/board/hooks/useBoardExerciseCatalog";
import {
  FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import styles from "./styles.module.css";

/** Padding ring kept for Excalidraw resize handles around the widget. */
const WIDGET_EDGE_PAD = 8;
const ZOOM_STEP = 0.1;

const setExcalidrawCanvasesPointerEvents = (
  root: Element | null,
  value: string,
) => {
  if (!root) return;
  root.querySelectorAll("canvas.excalidraw__canvas").forEach((node) => {
    (node as HTMLElement).style.pointerEvents = value;
  });
};

const clampBoardZoom = (value: number) =>
  Math.min(30, Math.max(0.1, value));

/** Mirror Excalidraw trackpad/ctrl-wheel zoom toward the cursor. */
const zoomBoardAtClientPoint = (
  api: ExcalidrawImperativeAPI,
  clientX: number,
  clientY: number,
  deltaY: number,
) => {
  const appState = api.getAppState();
  const currentZoom = appState.zoom?.value || 1;
  const sign = Math.sign(deltaY) || 1;
  const maxStep = ZOOM_STEP * 100;
  const absDelta = Math.abs(deltaY);
  let delta = deltaY;
  if (absDelta > maxStep) {
    delta = maxStep * sign;
  }
  let nextZoom = currentZoom - delta / 100;
  nextZoom +=
    Math.log10(Math.max(1, currentZoom)) *
    -sign *
    Math.min(1, absDelta / 20);
  nextZoom = clampBoardZoom(nextZoom);

  const appLayerX = clientX - (appState.offsetLeft || 0);
  const appLayerY = clientY - (appState.offsetTop || 0);
  const baseScrollX =
    appState.scrollX + (appLayerX - appLayerX / currentZoom);
  const baseScrollY =
    appState.scrollY + (appLayerY - appLayerY / currentZoom);
  const zoomOffsetScrollX = -(appLayerX - appLayerX / nextZoom);
  const zoomOffsetScrollY = -(appLayerY - appLayerY / nextZoom);

  api.updateScene({
    appState: {
      scrollX: baseScrollX + zoomOffsetScrollX,
      scrollY: baseScrollY + zoomOffsetScrollY,
      zoom: { value: nextZoom as NormalizedZoomValue },
    },
    captureUpdate: CaptureUpdateAction.NEVER,
  });
};

type TWidgetLayout = {
  elementId: string;
  /** Screen-space top-left inside the overlay host. */
  left: number;
  top: number;
  /** Screen-space size (scene × zoom) — outer clip box. */
  width: number;
  height: number;
  /** Unzoomed scene size — inner layout, scaled via CSS transform. */
  sceneWidth: number;
  sceneHeight: number;
  exId: number;
  lessonId: number;
  embedId: string;
  title?: string;
  exType?: string;
  exSnapshot?: TBoardExSnapshot;
};

type TPinLayout = {
  elementId: string;
  left: number;
  top: number;
  width: number;
  height: number;
  studentName?: string;
  snapshot?: string;
};

const widgetsLayoutEqual = (a: TWidgetLayout[], b: TWidgetLayout[]) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (
      x.elementId !== y.elementId ||
      x.left !== y.left ||
      x.top !== y.top ||
      x.width !== y.width ||
      x.height !== y.height ||
      x.sceneWidth !== y.sceneWidth ||
      x.sceneHeight !== y.sceneHeight ||
      x.exId !== y.exId ||
      x.lessonId !== y.lessonId ||
      x.embedId !== y.embedId ||
      x.title !== y.title ||
      x.exType !== y.exType ||
      x.exSnapshot !== y.exSnapshot
    ) {
      return false;
    }
  }
  return true;
};

const pinsLayoutEqual = (a: TPinLayout[], b: TPinLayout[]) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (
      x.elementId !== y.elementId ||
      x.left !== y.left ||
      x.top !== y.top ||
      x.width !== y.width ||
      x.height !== y.height ||
      x.studentName !== y.studentName ||
      x.snapshot !== y.snapshot
    ) {
      return false;
    }
  }
  return true;
};

/** True when widget intersects the visible host (with margin) — skip offscreen ExViewer. */
const isWidgetNearViewport = (
  widget: TWidgetLayout,
  host: HTMLElement | null,
) => {
  if (!host) return true;
  const margin = 120;
  const hb = host.getBoundingClientRect();
  const left = hb.left + widget.left;
  const top = hb.top + widget.top;
  const right = left + widget.width;
  const bottom = top + widget.height;
  return !(
    right < hb.left - margin ||
    left > hb.right + margin ||
    bottom < hb.top - margin ||
    top > hb.bottom + margin
  );
};

type TStudentOption = {
  id: number;
  name: string;
};

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  exercisesById: Record<number, TBoardExItem>;
  boardLessonId?: number;
  activeStudentId: number;
  isTeacher: boolean;
  canEditContent: boolean;
  students?: TStudentOption[];
  onActiveStudentChange?: (studentId: number) => void;
  onEditExercise?: (args: {
    ex: TBoardExItem;
    elementId: string;
  }) => void;
  onPinAnswer?: (args: {
    exId: number;
    lessonId: number;
    embedId: string;
    elementId: string;
    studentId: number;
    studentName?: string;
  }) => void;
  onRepairForeign?: (args: {
    elementId: string;
    exId: number;
    lessonId: number;
    title?: string;
    exType?: string;
  }) => void;
  repairBusy?: boolean;
  /** When true, widgets ignore pointer events so place-clicks hit the canvas. */
  placeActive?: boolean;
  onLessonIdsChange?: (lessonIds: number[]) => void;
};

export const BoardExerciseOverlay: FC<TProps> = ({
  api,
  exercisesById,
  boardLessonId = 0,
  activeStudentId,
  isTeacher,
  canEditContent,
  students = [],
  onActiveStudentChange,
  onEditExercise,
  onPinAnswer,
  onRepairForeign,
  repairBusy = false,
  placeActive = false,
  onLessonIdsChange,
}) => {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [widgets, setWidgets] = useState<TWidgetLayout[]>([]);
  const [pins, setPins] = useState<TPinLayout[]>([]);
  const [activeTool, setActiveTool] = useState("selection");
  const [zoomValue, setZoomValue] = useState(1);
  const rafRef = useRef(0);
  const lessonIdsKeyRef = useRef("");
  const widgetsRef = useRef<TWidgetLayout[]>([]);
  const hostRef = useRef<HTMLElement | null>(null);
  const activeToolRef = useRef(activeTool);
  const placeActiveRef = useRef(placeActive);
  const zoomRef = useRef(zoomValue);
  const punchActiveRef = useRef(false);
  const styleFixedIdsRef = useRef<Set<string>>(new Set());
  const headerDragRef = useRef<{
    elementId: string;
    pointerId: number;
    startSceneX: number;
    startSceneY: number;
    originX: number;
    originY: number;
  } | null>(null);

  /**
   * Widgets stay under the canvas (ink on top of white cards). Selection tool
   * punches pointer-events through Excalidraw canvases over the widget body.
   */
  const widgetsInteractive = !placeActive && activeTool === "selection";
  const canDragByHeader = widgetsInteractive && canEditContent;

  const focusExcalidraw = useCallback(() => {
    const root =
      (hostRef.current?.closest(".excalidraw") as HTMLElement | null) ||
      (document.querySelector(
        "[data-board-editor-wrap] .excalidraw",
      ) as HTMLElement | null);
    root?.focus?.({ preventScroll: true });
  }, []);

  const beginHeaderDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, elementId: string) => {
      if (!api || !canDragByHeader) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest?.(
          "button, select, input, textarea, a, [data-no-board-drag]",
        )
      ) {
        return;
      }

      const element = api
        .getSceneElements()
        .find((item) => item.id === elementId && !item.isDeleted);
      if (!element || element.locked) return;

      event.preventDefault();
      event.stopPropagation();

      const scene = clientToSceneCoords(api, event.clientX, event.clientY);
      headerDragRef.current = {
        elementId,
        pointerId: event.pointerId,
        startSceneX: scene.x,
        startSceneY: scene.y,
        originX: element.x,
        originY: element.y,
      };

      api.updateScene({
        appState: {
          selectedElementIds: { [elementId]: true },
        },
        captureUpdate: CaptureUpdateAction.NEVER,
      });

      event.currentTarget.setPointerCapture(event.pointerId);
      // Keep Excalidraw focused so Backspace/Delete still work after header drag.
      focusExcalidraw();
    },
    [api, canDragByHeader, focusExcalidraw],
  );

  const moveHeaderDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = headerDragRef.current;
      if (!api || !drag || drag.pointerId !== event.pointerId) return;

      const scene = clientToSceneCoords(api, event.clientX, event.clientY);
      const element = api
        .getSceneElements()
        .find((item) => item.id === drag.elementId && !item.isDeleted);
      if (!element) return;

      mutateElement(element as never, {
        x: drag.originX + (scene.x - drag.startSceneX),
        y: drag.originY + (scene.y - drag.startSceneY),
      });
    },
    [api],
  );

  const endHeaderDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = headerDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      headerDragRef.current = null;

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      if (!api) return;
      // Commit the move so realtime / persist pick it up.
      api.updateScene({
        elements: api.getSceneElementsIncludingDeleted(),
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      focusExcalidraw();
    },
    [api, focusExcalidraw],
  );

  // Backspace/Delete while exercise is selected via header (Excalidraw may not
  // have focus because the chrome swallowed the pointer gesture).
  useEffect(() => {
    if (!api || !canEditContent) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Backspace" && event.key !== "Delete") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest?.(
          'input, textarea, select, [contenteditable="true"], [role="textbox"]',
        )
      ) {
        return;
      }
      const selected = api.getAppState().selectedElementIds || {};
      const ids = Object.keys(selected).filter((id) => Boolean(selected[id]));
      if (!ids.length) return;
      const idSet = new Set(ids);
      const selectedElements = api
        .getSceneElements()
        .filter((el) => idSet.has(el.id) && !el.isDeleted);
      if (!selectedElements.length) return;
      const hasBoardEx = selectedElements.some((el) =>
        isBoardExerciseElement(el),
      );
      if (!hasBoardEx) return;

      event.preventDefault();
      event.stopPropagation();
      for (const el of selectedElements) {
        mutateElement(el as never, { isDeleted: true });
      }
      api.updateScene({
        elements: api.getSceneElementsIncludingDeleted(),
        appState: { selectedElementIds: {} },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      focusExcalidraw();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [api, canEditContent, focusExcalidraw]);

  useEffect(() => {
    widgetsRef.current = widgets;
  }, [widgets]);

  useEffect(() => {
    hostRef.current = host;
  }, [host]);

  useEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);

  useEffect(() => {
    placeActiveRef.current = placeActive;
  }, [placeActive]);

  useEffect(() => {
    zoomRef.current = zoomValue;
  }, [zoomValue]);

  useEffect(() => {
    if (!api) {
      setActiveTool("selection");
      return;
    }
    const syncTool = () => {
      const appState = api.getAppState();
      setActiveTool(appState.activeTool?.type || "selection");
      setZoomValue(appState.zoom?.value || 1);
    };
    syncTool();
    return api.onChange((_elements, appState) => {
      setActiveTool(appState.activeTool?.type || "selection");
      setZoomValue(appState.zoom?.value || 1);
    });
  }, [api]);

  useEffect(() => {
    if (!api || !host) {
      return;
    }

    const root = host.closest(".excalidraw");

    const clearPunch = () => {
      if (!punchActiveRef.current) return;
      punchActiveRef.current = false;
      setExcalidrawCanvasesPointerEvents(root, "");
    };

    const pointOverWidget = (clientX: number, clientY: number) => {
      const layer = hostRef.current;
      if (!layer) return false;
      const hostRect = layer.getBoundingClientRect();
      return widgetsRef.current.some((widget) => {
        const edgePad = Math.max(
          2,
          Math.round(WIDGET_EDGE_PAD * zoomRef.current),
        );
        const left = hostRect.left + widget.left + edgePad;
        const top = hostRect.top + widget.top + edgePad;
        const right = hostRect.left + widget.left + widget.width - edgePad;
        const bottom = hostRect.top + widget.top + widget.height - edgePad;
        return (
          clientX >= left &&
          clientX <= right &&
          clientY >= top &&
          clientY <= bottom
        );
      });
    };

    const syncPunch = (clientX: number, clientY: number) => {
      const allowPunch =
        !placeActiveRef.current && activeToolRef.current === "selection";
      if (!allowPunch || !pointOverWidget(clientX, clientY)) {
        clearPunch();
        return;
      }
      if (punchActiveRef.current) return;
      punchActiveRef.current = true;
      setExcalidrawCanvasesPointerEvents(root, "none");
    };

    const onPointerMove = (event: PointerEvent) => {
      syncPunch(event.clientX, event.clientY);
    };
    const onPointerDown = (event: PointerEvent) => {
      syncPunch(event.clientX, event.clientY);
    };

    const onWheelCapture = (event: WheelEvent) => {
      if (!pointOverWidget(event.clientX, event.clientY)) return;
      // Widgets sit under a pointer-events punch / own scrollables, so Excalidraw
      // never sees trackpad wheel here — mirror its zoom + pan handlers.
      event.preventDefault();
      event.stopPropagation();

      if (event.ctrlKey || event.metaKey) {
        zoomBoardAtClientPoint(api, event.clientX, event.clientY, event.deltaY);
        return;
      }

      const appState = api.getAppState();
      const zoom = appState.zoom?.value || 1;
      if (event.shiftKey) {
        api.updateScene({
          appState: {
            scrollX:
              appState.scrollX - (event.deltaY || event.deltaX) / zoom,
          },
          captureUpdate: CaptureUpdateAction.NEVER,
        });
        return;
      }
      api.updateScene({
        appState: {
          scrollX: appState.scrollX - event.deltaX / zoom,
          scrollY: appState.scrollY - event.deltaY / zoom,
        },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length > 1) clearPunch();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("wheel", onWheelCapture, {
      passive: false,
      capture: true,
    });
    window.addEventListener("touchstart", onTouchStart, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("wheel", onWheelCapture, true);
      window.removeEventListener("touchstart", onTouchStart, true);
      clearPunch();
    };
  }, [api, host]);

  useEffect(() => {
    if (widgetsInteractive) return;
    const root = hostRef.current?.closest(".excalidraw") || null;
    punchActiveRef.current = false;
    setExcalidrawCanvasesPointerEvents(root, "");
  }, [widgetsInteractive]);

  useEffect(() => {
    if (!api) {
      setHost(null);
      setWidgets([]);
      setPins([]);
      return;
    }

    let cancelled = false;
    let layer: HTMLElement | null = null;

    const ensureHost = () => {
      const root =
        document.querySelector("[data-board-editor-wrap] .excalidraw") ||
        document.querySelector(".excalidraw");
      if (!root) return null;
      let next = root.querySelector(
        "[data-board-ex-layer]",
      ) as HTMLElement | null;
      if (!next) {
        next = document.createElement("div");
        next.dataset.boardExLayer = "1";
        next.className = styles.layer;
      } else {
        next.className = styles.layer;
      }
      // Under Excalidraw canvases so pen ink paints above the white cards.
      const firstCanvas = root.querySelector("canvas.excalidraw__canvas");
      if (firstCanvas && firstCanvas.parentElement === root) {
        if (next.nextSibling !== firstCanvas && firstCanvas !== next) {
          root.insertBefore(next, firstCanvas);
        }
      } else if (next.parentElement !== root) {
        root.appendChild(next);
      }
      layer = next;
      return next;
    };

    const sync = () => {
      if (cancelled) return;
      const nextHost = ensureHost();
      if (!nextHost) return;
      setHost((current) => (current === nextHost ? current : nextHost));

      const hostRect = nextHost.getBoundingClientRect();
      const appState = api.getAppState();
      const zoom = appState.zoom?.value || 1;
      const nextWidgets: TWidgetLayout[] = [];
      const nextPins: TPinLayout[] = [];
      const lessonIds: number[] = [];

      for (const element of api.getSceneElements()) {
        if (isBoardExerciseElement(element) && element.type === "rectangle") {
          const data = readBoardExerciseData(element);
          if (!data) continue;
          // Keep anchor clear so the white HTML card under the canvas shows.
          // Rotation is unsupported for HTML exercise widgets — snap angle back.
          // Only mutate once per element id to avoid onChange/FPS churn.
          if (!styleFixedIdsRef.current.has(element.id)) {
            const needsStyleFix =
              element.backgroundColor !== "transparent" ||
              (typeof element.opacity === "number" && element.opacity < 100) ||
              (typeof element.angle === "number" && element.angle !== 0);
            if (needsStyleFix) {
              mutateElement(element as never, {
                backgroundColor: "transparent",
                opacity: 100,
                angle: 0,
              });
            }
            styleFixedIdsRef.current.add(element.id);
          }
          lessonIds.push(data.lessonId);
          const { x, y } = sceneCoordsToViewportCoords(
            { sceneX: element.x, sceneY: element.y },
            appState,
          );
          nextWidgets.push({
            elementId: element.id,
            left: x - hostRect.left,
            top: y - hostRect.top,
            width: element.width * zoom,
            height: element.height * zoom,
            sceneWidth: element.width,
            sceneHeight: element.height,
            exId: data.exId,
            lessonId: data.lessonId,
            embedId: data.embedId || element.id,
            title: data.title,
            exType: data.exType,
            exSnapshot: data.exSnapshot,
          });
          continue;
        }
        if (isBoardAnswerPinElement(element) && element.type === "rectangle") {
          const data = readBoardAnswerPinData(element);
          if (!data) continue;
          const { x, y } = sceneCoordsToViewportCoords(
            { sceneX: element.x, sceneY: element.y },
            appState,
          );
          nextPins.push({
            elementId: element.id,
            left: x - hostRect.left,
            top: y - hostRect.top,
            width: element.width * zoom,
            height: element.height * zoom,
            studentName: data.studentName,
            snapshot: data.snapshot,
          });
        }
      }

      const lessonKey = Array.from(new Set(lessonIds))
        .sort((a, b) => a - b)
        .join(",");
      if (lessonKey !== lessonIdsKeyRef.current) {
        lessonIdsKeyRef.current = lessonKey;
        onLessonIdsChange?.(
          lessonKey ? lessonKey.split(",").map(Number) : [],
        );
      }

      setWidgets((prev) =>
        widgetsLayoutEqual(prev, nextWidgets) ? prev : nextWidgets,
      );
      setPins((prev) => (pinsLayoutEqual(prev, nextPins) ? prev : nextPins));
    };

    const schedule = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        sync();
      });
    };

    sync();
    const unsubscribe = api.onChange(schedule);
    window.addEventListener("resize", schedule);

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener("resize", schedule);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      layer?.remove();
    };
  }, [api, onLessonIdsChange]);

  const content = useMemo(() => {
    if (!host) return null;
    return (
      <>
        {widgets.map((widget) => {
          const fromCatalog = exercisesById[widget.exId];
          // Prefer board-local snapshot (clone) so edits on the board don't
          // depend on / get overwritten by the source 2easy lesson catalog.
          const ex: TBoardExItem | undefined = widget.exSnapshot?.type
            ? {
                id: widget.exId,
                type: widget.exSnapshot.type,
                lesson_id: widget.lessonId,
                data: widget.exSnapshot.data || {},
                title: widget.exSnapshot.title || widget.title,
              }
            : fromCatalog;
          const title = (() => {
            if (ex) {
              const fromCatalog = titleFromEx(ex);
              if (fromCatalog) return fromCatalog;
            }
            const stored = (widget.title || "").trim();
            if (
              stored &&
              stored !== widget.exType &&
              stored !== ex?.type &&
              !/^board-create-/i.test(stored)
            ) {
              return stored;
            }
            return titleFromEx({
              type: widget.exType || ex?.type,
              title: stored,
            });
          })();
          return (
            <div
              key={widget.elementId}
              className={[
                styles.widget,
                widgetsInteractive ? "" : styles.widgetCanvasPassthrough,
              ]
                .filter(Boolean)
                .join(" ")}
              style={{
                left: widget.left,
                top: widget.top,
                width: widget.width,
                height: widget.height,
              }}
              data-board-exercise-widget={widget.embedId}
              onPointerDown={
                widgetsInteractive
                  ? (event) => event.stopPropagation()
                  : undefined
              }
            >
              {/*
                Layout in scene pixels, then scale with board zoom so chrome,
                exercise content and pen ink stay locked together.
              */}
              <div
                className={styles.widgetScale}
                style={{
                  width: widget.sceneWidth,
                  height: widget.sceneHeight,
                  transform: `scale(${zoomValue})`,
                }}
              >
                <div
                  className={`${styles.chrome}${canDragByHeader ? ` ${styles.chromeDraggable}` : ""}`}
                  onPointerDown={
                    canDragByHeader
                      ? (event) => beginHeaderDrag(event, widget.elementId)
                      : undefined
                  }
                  onPointerMove={canDragByHeader ? moveHeaderDrag : undefined}
                  onPointerUp={canDragByHeader ? endHeaderDrag : undefined}
                  onPointerCancel={canDragByHeader ? endHeaderDrag : undefined}
                >
                  <div className={styles.title} title={title}>
                    {title}
                  </div>
                  {isTeacher && students.length > 0 ? (
                    <select
                      className={styles.chromeSelect}
                      value={activeStudentId || ""}
                      aria-label="Ученик"
                      title={
                        students.find((s) => s.id === activeStudentId)?.name ||
                        "Ученик"
                      }
                      onChange={(event) =>
                        onActiveStudentChange?.(Number(event.target.value) || 0)
                      }
                    >
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.name}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  {canEditContent && ex ? (
                    <button
                      type="button"
                      className={styles.chromeBtn}
                      onClick={() =>
                        onEditExercise?.({
                          ex,
                          elementId: widget.elementId,
                        })
                      }
                    >
                      Изменить
                    </button>
                  ) : null}
                  {canEditContent &&
                  onRepairForeign &&
                  boardLessonId > 0 &&
                  widget.lessonId > 0 &&
                  widget.lessonId !== boardLessonId ? (
                    <button
                      type="button"
                      className={styles.chromeBtnWarn}
                      disabled={repairBusy}
                      onClick={() =>
                        onRepairForeign({
                          elementId: widget.elementId,
                          exId: widget.exId,
                          lessonId: widget.lessonId,
                          title: widget.title,
                          exType: widget.exType,
                        })
                      }
                    >
                      {repairBusy ? "Копируем…" : "Для учеников"}
                    </button>
                  ) : null}
                </div>
                <div className={styles.body}>
                  {ex && isWidgetNearViewport(widget, host) ? (
                    <EditorLessonIdProvider
                      lessonId={
                        widget.lessonId ||
                        Number(ex.lesson_id || 0) ||
                        null
                      }
                    >
                      <ExViewer
                        type={ex.type}
                        id={ex.id}
                        data={ex.data}
                        activeStudentId={activeStudentId}
                        isView
                        isPresentationMode={false}
                        disableDraw
                      />
                    </EditorLessonIdProvider>
                  ) : ex ? (
                    <div className={styles.missing}>Задание за пределами экрана…</div>
                  ) : (
                    <div className={styles.missing}>
                      {(() => {
                        const foreign =
                          boardLessonId > 0 &&
                          widget.lessonId > 0 &&
                          widget.lessonId !== boardLessonId;
                        if (isTeacher) {
                          return (
                            <>
                              Задание не загрузилось.
                              {foreign && onRepairForeign ? (
                                <>
                                  {" "}
                                  <button
                                    type="button"
                                    className={styles.missingAction}
                                    disabled={repairBusy}
                                    onClick={() =>
                                      onRepairForeign({
                                        elementId: widget.elementId,
                                        exId: widget.exId,
                                        lessonId: widget.lessonId,
                                        title: widget.title,
                                        exType: widget.exType,
                                      })
                                    }
                                  >
                                    Скопировать в урок доски
                                  </button>
                                </>
                              ) : (
                                " Подождите или обновите страницу."
                              )}
                            </>
                          );
                        }
                        if (foreign || (!boardLessonId && widget.lessonId > 0)) {
                          return (
                            <>
                              Это задание из другого урока и пока недоступно.
                              Попросите учителя открыть доску ещё раз — контент
                              подтянется автоматически.
                            </>
                          );
                        }
                        return <>Задание загружается…</>;
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {pins.map((pin) => (
          <div
            key={pin.elementId}
            className={styles.pinCard}
            style={{
              left: pin.left,
              top: pin.top,
              width: pin.width,
              height: pin.height,
            }}
          >
            {pin.snapshot ||
              `Ответ: ${pin.studentName || "ученик"}`}
          </div>
        ))}
      </>
    );
  }, [
    activeStudentId,
    beginHeaderDrag,
    boardLessonId,
    canDragByHeader,
    canEditContent,
    endHeaderDrag,
    exercisesById,
    host,
    isTeacher,
    moveHeaderDrag,
    onActiveStudentChange,
    onEditExercise,
    onPinAnswer,
    onRepairForeign,
    pins,
    placeActive,
    repairBusy,
    students,
    widgets,
    widgetsInteractive,
    zoomValue,
  ]);

  if (!host || (widgets.length === 0 && pins.length === 0)) {
    return null;
  }

  return createPortal(content, host);
};
