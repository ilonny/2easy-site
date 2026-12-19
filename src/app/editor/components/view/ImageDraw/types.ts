export type TImageDrawPoint = { x: number; y: number };

export type TImageDrawObjectType =
  | "path"
  | "text"
  | "rect"
  | "ellipse"
  | "line"
  | "arrow";

export type TImageDrawObject = {
  id: string;
  author: string;
  type: TImageDrawObjectType;
  color: string;
  width: number;
  points?: TImageDrawPoint[];
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  x2?: number;
  y2?: number;
  text?: string;
};

export type TImageDrawState = {
  v: 1;
  w: number;
  h: number;
  objects: TImageDrawObject[];
};

export type TImageDrawOp =
  | { op: "upsert"; object: TImageDrawObject }
  | { op: "delete"; id: string }
  | { op: "clear" };

export type TImageDrawTool =
  | "pen"
  | "eraser"
  | "rect"
  | "ellipse"
  | "line"
  | "arrow";

export const EMPTY_IMAGE_DRAW_STATE: TImageDrawState = {
  v: 1,
  w: 1,
  h: 1,
  objects: [],
};

export const IMAGE_DRAW_COLORS = [
  "#E53935",
  "#1E88E5",
  "#43A047",
  "#FDD835",
  "#8E24AA",
  "#111111",
  "#FFFFFF",
];

export const imageDrawQId = (index: number) => `img:${index}`;
