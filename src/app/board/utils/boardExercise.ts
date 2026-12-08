"use client";

import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  mutateElement,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { getViewportCenterSceneCoords } from "./boardExcalidrawCoords";

export const BOARD_EXERCISE_WIDTH = 420;
export const BOARD_EXERCISE_HEIGHT = 340;

export const BOARD_EXERCISE_CUSTOM = {
  boardExercise: true,
} as const;

export const BOARD_ANSWER_PIN_CUSTOM = {
  boardAnswerPin: true,
} as const;

/** Compact exercise payload so board peers can render without /ex/list access. */
export type TBoardExSnapshot = {
  type: string;
  data: Record<string, unknown>;
  title?: string;
};

export type TBoardExerciseCustomData = {
  boardExercise: true;
  exId: number;
  lessonId: number;
  embedId: string;
  title?: string;
  exType?: string;
  /** Present when placed from a lesson the peer may not open. */
  exSnapshot?: TBoardExSnapshot;
};

export type TBoardAnswerPinCustomData = {
  boardAnswerPin: true;
  exId: number;
  lessonId: number;
  studentId: number;
  studentName?: string;
  snapshot?: string;
  sourceEmbedId?: string;
};

export const isBoardExerciseElement = (element: {
  isDeleted?: boolean;
  customData?: Record<string, unknown> | null;
}) =>
  !element.isDeleted && element.customData?.boardExercise === true;

export const isBoardAnswerPinElement = (element: {
  isDeleted?: boolean;
  customData?: Record<string, unknown> | null;
}) =>
  !element.isDeleted && element.customData?.boardAnswerPin === true;

export const readBoardExerciseData = (
  element: { customData?: Record<string, unknown> | null },
): TBoardExerciseCustomData | null => {
  const data = element.customData;
  if (!data || data.boardExercise !== true) {
    return null;
  }
  const exId = Number(data.exId || 0);
  const lessonId = Number(data.lessonId || 0);
  if (!exId || !lessonId) {
    return null;
  }
  const rawSnap = data.exSnapshot;
  let exSnapshot: TBoardExSnapshot | undefined;
  if (rawSnap && typeof rawSnap === "object" && !Array.isArray(rawSnap)) {
    const snap = rawSnap as Record<string, unknown>;
    const type = String(snap.type || "");
    if (type) {
      exSnapshot = {
        type,
        data:
          snap.data && typeof snap.data === "object" && !Array.isArray(snap.data)
            ? (snap.data as Record<string, unknown>)
            : {},
        title: typeof snap.title === "string" ? snap.title : undefined,
      };
    }
  }
  return {
    boardExercise: true,
    exId,
    lessonId,
    embedId: String(data.embedId || ""),
    title: typeof data.title === "string" ? data.title : undefined,
    exType: typeof data.exType === "string" ? data.exType : undefined,
    exSnapshot,
  };
};

export const readBoardAnswerPinData = (
  element: { customData?: Record<string, unknown> | null },
): TBoardAnswerPinCustomData | null => {
  const data = element.customData;
  if (!data || data.boardAnswerPin !== true) {
    return null;
  }
  const exId = Number(data.exId || 0);
  const lessonId = Number(data.lessonId || 0);
  const studentId = Number(data.studentId || 0);
  if (!exId || !lessonId || !studentId) {
    return null;
  }
  return {
    boardAnswerPin: true,
    exId,
    lessonId,
    studentId,
    studentName:
      typeof data.studentName === "string" ? data.studentName : undefined,
    snapshot: typeof data.snapshot === "string" ? data.snapshot : undefined,
    sourceEmbedId:
      typeof data.sourceEmbedId === "string" ? data.sourceEmbedId : undefined,
  };
};

type TInsertExerciseArgs = {
  exId: number;
  lessonId: number;
  title?: string;
  exType?: string;
  exSnapshot?: TBoardExSnapshot;
  at?: { x: number; y: number };
  width?: number;
  height?: number;
};

/** Places a translucent anchor rectangle that BoardExerciseOverlay mounts on. */
export const insertBoardExerciseAnchor = (
  api: ExcalidrawImperativeAPI,
  args: TInsertExerciseArgs,
) => {
  const point = args.at || getViewportCenterSceneCoords(api);
  const width = args.width || BOARD_EXERCISE_WIDTH;
  const height = args.height || BOARD_EXERCISE_HEIGHT;
  const embedId = crypto.randomUUID();
  const elementId = crypto.randomUUID();

  const customData: TBoardExerciseCustomData = {
    ...BOARD_EXERCISE_CUSTOM,
    exId: args.exId,
    lessonId: args.lessonId,
    embedId,
    title: args.title || "",
    exType: args.exType || "",
    ...(args.exSnapshot ? { exSnapshot: args.exSnapshot } : {}),
  };
  const newElements = convertToExcalidrawElements(
    [
      {
        type: "rectangle" as const,
        id: elementId,
        x: point.x - width / 2,
        y: point.y - height / 2,
        width,
        height,
        // Transparent fill — white card is the HTML widget under the canvas so
        // pen ink (on the canvas) stays visually above the exercise.
        backgroundColor: "transparent",
        strokeColor: "#7c6cf0",
        fillStyle: "solid" as const,
        strokeWidth: 2,
        roughness: 0,
        roundness: { type: 3 },
        opacity: 100,
        angle: 0,
        locked: false,
        customData,
      },
    ],
    { regenerateIds: false },
  ).map((element) =>
    element.type === "rectangle"
      ? { ...element, customData: { ...(element.customData || {}), ...customData } }
      : element,
  );

  api.updateScene({
    elements: [...api.getSceneElementsIncludingDeleted(), ...newElements],
    appState: {
      selectedElementIds: Object.fromEntries(
        newElements.map((element) => [element.id, true]),
      ),
      editingTextElement: null,
      newElement: null,
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  // Excalidraw / realtime reconcile can drop customData on freshly converted
  // skeletons — re-stamp so BoardExerciseOverlay keeps recognizing the anchor.
  for (const created of newElements) {
    const live = api
      .getSceneElements()
      .find((element) => element.id === created.id);
    if (!live) continue;
    mutateElement(live, {
      customData: {
        ...(live.customData || {}),
        ...customData,
      },
    });
  }

  return { elements: newElements, embedId };
};

type TInsertPinArgs = {
  exId: number;
  lessonId: number;
  studentId: number;
  studentName?: string;
  snapshot?: string;
  sourceEmbedId?: string;
  at?: { x: number; y: number };
};

export const insertBoardAnswerPin = (
  api: ExcalidrawImperativeAPI,
  args: TInsertPinArgs,
) => {
  const point = args.at || getViewportCenterSceneCoords(api);
  const width = 220;
  const height = 120;
  const elementId = crypto.randomUUID();
  const label =
    args.snapshot?.trim() ||
    `Ответ: ${args.studentName || `ученик ${args.studentId}`}`;

  const customData = {
    ...BOARD_ANSWER_PIN_CUSTOM,
    exId: args.exId,
    lessonId: args.lessonId,
    studentId: args.studentId,
    studentName: args.studentName || "",
    snapshot: args.snapshot || "",
    sourceEmbedId: args.sourceEmbedId || "",
  };
  const newElements = convertToExcalidrawElements(
    [
      {
        type: "rectangle" as const,
        id: elementId,
        x: point.x - width / 2,
        y: point.y - height / 2,
        width,
        height,
        backgroundColor: "#e7f5ff",
        strokeColor: "#339af0",
        fillStyle: "solid" as const,
        strokeWidth: 1,
        roughness: 0,
        roundness: { type: 3 },
        label: {
          text: label.slice(0, 180),
          fontSize: 14,
          strokeColor: "#1864ab",
          textAlign: "center" as const,
          verticalAlign: "middle" as const,
        },
        customData,
      },
    ],
    { regenerateIds: false },
  ).map((element) =>
    element.type === "rectangle"
      ? { ...element, customData: { ...(element.customData || {}), ...customData } }
      : element,
  );

  api.updateScene({
    elements: [...api.getSceneElementsIncludingDeleted(), ...newElements],
    appState: {
      selectedElementIds: Object.fromEntries(
        newElements.map((element) => [element.id, true]),
      ),
      editingTextElement: null,
      newElement: null,
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  for (const created of newElements) {
    if (created.type !== "rectangle") continue;
    const live = api
      .getSceneElements()
      .find((element) => element.id === created.id);
    if (!live) continue;
    mutateElement(live, {
      customData: {
        ...(live.customData || {}),
        ...customData,
      },
    });
  }

  return newElements;
};

/** Stamp catalog payload onto an existing anchor so peers can render offline. */
export const stampBoardExerciseSnapshot = (
  api: ExcalidrawImperativeAPI,
  elementId: string,
  snapshot: TBoardExSnapshot,
) => {
  const element = api
    .getSceneElements()
    .find((el) => el.id === elementId && isBoardExerciseElement(el));
  if (!element) return false;
  const existing = readBoardExerciseData(element);
  if (existing?.exSnapshot?.type) return false;
  return writeBoardExerciseSnapshot(api, elementId, snapshot);
};

/**
 * Always write/replace the board-local exercise clone (exSnapshot).
 * Used after teacher edits a foreign/standalone board widget so the 2easy
 * original lesson exercise stays untouched.
 */
export const writeBoardExerciseSnapshot = (
  api: ExcalidrawImperativeAPI,
  elementId: string,
  snapshot: TBoardExSnapshot,
) => {
  const element = api
    .getSceneElements()
    .find((el) => el.id === elementId && isBoardExerciseElement(el));
  if (!element) return false;
  const existing = readBoardExerciseData(element);
  mutateElement(element as never, {
    customData: {
      ...(element.customData || {}),
      ...BOARD_EXERCISE_CUSTOM,
      exSnapshot: snapshot,
      title: snapshot.title || existing?.title || "",
      exType: snapshot.type || existing?.exType || "",
    },
  });
  api.updateScene({
    elements: api.getSceneElementsIncludingDeleted(),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
  return true;
};

/** Flatten lesson/catalog exercise into EditorRootModal defaultValues shape. */
export const flattenBoardExForEditor = (
  ex: {
    id?: number;
    type?: string;
    data?: Record<string, unknown> | null;
    sortIndex?: number;
    title?: string;
  },
  opts?: { stripId?: boolean },
) => {
  const data =
    ex.data && typeof ex.data === "object" && !Array.isArray(ex.data)
      ? ex.data
      : {};
  return {
    ...data,
    ...(opts?.stripId ? {} : { id: ex.id }),
    type: ex.type,
    sortIndex: ex.sortIndex,
    ...(typeof ex.title === "string" && ex.title && !data.title
      ? { title: ex.title }
      : {}),
  };
};

/** Retarget an existing board widget to a copied exercise on the board lesson. */
export const retargetBoardExerciseAnchor = (
  api: ExcalidrawImperativeAPI,
  elementId: string,
  args: {
    exId: number;
    lessonId: number;
    title?: string;
    exType?: string;
    exSnapshot?: TBoardExSnapshot;
  },
) => {
  const element = api
    .getSceneElements()
    .find((el) => el.id === elementId && isBoardExerciseElement(el));
  if (!element) return false;

  // mutateElement bumps version/versionNonce so board sync + persist fire.
  mutateElement(element as never, {
    customData: {
      ...(element.customData || {}),
      ...BOARD_EXERCISE_CUSTOM,
      exId: args.exId,
      lessonId: args.lessonId,
      title: args.title ?? element.customData?.title ?? "",
      exType: args.exType ?? element.customData?.exType ?? "",
      ...(args.exSnapshot ? { exSnapshot: args.exSnapshot } : {}),
    },
  });
  api.updateScene({
    elements: api.getSceneElementsIncludingDeleted(),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
  return true;
};
