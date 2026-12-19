import {
  EMPTY_IMAGE_DRAW_STATE,
  type TImageDrawObject,
  type TImageDrawOp,
  type TImageDrawState,
} from "./types";

export const parseImageDrawState = (raw: unknown): TImageDrawState => {
  try {
    const value = typeof raw === "string" ? JSON.parse(raw || "{}") : raw;
    if (!value || typeof value !== "object") return EMPTY_IMAGE_DRAW_STATE;
    const row = value as TImageDrawState;
    if (Number(row.v) !== 1 || !Array.isArray(row.objects)) {
      return EMPTY_IMAGE_DRAW_STATE;
    }
    return {
      v: 1,
      w: Number(row.w) > 0 ? Number(row.w) : 1,
      h: Number(row.h) > 0 ? Number(row.h) : 1,
      objects: row.objects.filter((object) => object && object.id),
    };
  } catch {
    return EMPTY_IMAGE_DRAW_STATE;
  }
};

export const applyImageDrawOp = (
  state: TImageDrawState,
  op: TImageDrawOp,
): TImageDrawState => {
  if (op.op === "clear") return { ...state, objects: [] };
  if (op.op === "delete") {
    return {
      ...state,
      objects: state.objects.filter((object) => object.id !== op.id),
    };
  }
  return {
    ...state,
    objects: [
      ...state.objects.filter((object) => object.id !== op.object.id),
      op.object,
    ],
  };
};

export const newImageDrawId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `d-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

export const hitTestImageDrawObject = (
  object: TImageDrawObject,
  x: number,
  y: number,
  radius = 0.03,
) => {
  if (object.type === "path" && object.points?.length) {
    return object.points.some(
      (point) => Math.hypot(point.x - x, point.y - y) <= radius,
    );
  }
  if (object.type === "text") {
    return Math.hypot((object.x || 0) - x, (object.y || 0) - y) <= radius * 2;
  }
  if (object.type === "rect" || object.type === "ellipse") {
    const left = Math.min(object.x || 0, (object.x || 0) + (object.w || 0));
    const top = Math.min(object.y || 0, (object.y || 0) + (object.h || 0));
    const right = left + Math.abs(object.w || 0);
    const bottom = top + Math.abs(object.h || 0);
    return x >= left - radius && x <= right + radius && y >= top - radius && y <= bottom + radius;
  }
  const x1 = object.x || 0;
  const y1 = object.y || 0;
  const x2 = object.x2 || 0;
  const y2 = object.y2 || 0;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (len * len)));
  return Math.hypot(x1 + dx * t - x, y1 + dy * t - y) <= radius;
};

export const buildArrowGeometry = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  boxW: number,
  boxH: number,
  strokePx: number,
) => {
  const width = Math.max(1, boxW);
  const height = Math.max(1, boxH);
  const sx = x1 * width;
  const sy = y1 * height;
  const ex = x2 * width;
  const ey = y2 * height;
  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const headLen = Math.min(len * 0.42, Math.max(14, strokePx * 3.6));
  const headW = headLen * 0.46;
  const bx = ex - ux * headLen;
  const by = ey - uy * headLen;
  const px = -uy;
  const py = ux;
  return {
    lineX2: bx / width,
    lineY2: by / height,
    points: `${x2},${y2} ${(bx + px * headW) / width},${(by + py * headW) / height} ${(bx - px * headW) / width},${(by - py * headW) / height}`,
  };
};
