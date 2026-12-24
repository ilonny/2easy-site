"use client";

import {
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { T } from "@/i18n/T";
import {
  buildArrowGeometry,
  hitTestImageDrawObject,
  newImageDrawId,
} from "./layer";
import {
  IMAGE_DRAW_COLORS,
  type TImageDrawObject,
  type TImageDrawPoint,
  type TImageDrawState,
  type TImageDrawTool,
} from "./types";

type TProps = {
  src: string;
  alt?: string;
  imgClass: string;
  state: TImageDrawState;
  canDraw: boolean;
  author: string;
  gallerySrcs?: string[];
  galleryIndex?: number;
  onUpsert: (object: TImageDrawObject) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  onUndo: () => void;
};

const toNorm = (
  event: ReactPointerEvent<SVGSVGElement>,
  svg: SVGSVGElement,
): TImageDrawPoint => {
  const rect = svg.getBoundingClientRect();
  const x = rect.width ? (event.clientX - rect.left) / rect.width : 0;
  const y = rect.height ? (event.clientY - rect.top) / rect.height : 0;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
};

const renderObject = (
  object: TImageDrawObject,
  box: { w: number; h: number },
) => {
  if (object.type === "path" && object.points?.length) {
    const d = object.points
      .map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`)
      .join(" ");
    return (
      <path
        key={object.id}
        d={d}
        fill="none"
        stroke={object.color}
        strokeWidth={object.width}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    );
  }
  if (object.type === "text") {
    return (
      <text
        key={object.id}
        x={object.x}
        y={object.y}
        fill={object.color}
        fontSize={Math.max(0.035, object.width / 120)}
        fontWeight={700}
      >
        {object.text}
      </text>
    );
  }
  if (object.type === "rect") {
    return (
      <rect
        key={object.id}
        x={Math.min(object.x || 0, (object.x || 0) + (object.w || 0))}
        y={Math.min(object.y || 0, (object.y || 0) + (object.h || 0))}
        width={Math.abs(object.w || 0)}
        height={Math.abs(object.h || 0)}
        fill="none"
        stroke={object.color}
        strokeWidth={object.width}
        vectorEffect="non-scaling-stroke"
      />
    );
  }
  if (object.type === "ellipse") {
    const x = object.x || 0;
    const y = object.y || 0;
    const w = object.w || 0;
    const h = object.h || 0;
    return (
      <ellipse
        key={object.id}
        cx={x + w / 2}
        cy={y + h / 2}
        rx={Math.abs(w / 2)}
        ry={Math.abs(h / 2)}
        fill="none"
        stroke={object.color}
        strokeWidth={object.width}
        vectorEffect="non-scaling-stroke"
      />
    );
  }
  const arrow =
    object.type === "arrow"
      ? buildArrowGeometry(
          object.x || 0,
          object.y || 0,
          object.x2 || 0,
          object.y2 || 0,
          box.w,
          box.h,
          object.width,
        )
      : null;
  return (
    <g key={object.id}>
      <line
        x1={object.x}
        y1={object.y}
        x2={arrow ? arrow.lineX2 : object.x2}
        y2={arrow ? arrow.lineY2 : object.y2}
        stroke={object.color}
        strokeWidth={object.width}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {arrow && <polygon points={arrow.points} fill={object.color} />}
    </g>
  );
};

export const ImageDrawOverlay = ({
  src,
  alt = "",
  imgClass,
  state,
  canDraw,
  author,
  gallerySrcs,
  galleryIndex = 0,
  onUpsert,
  onDelete,
  onClear,
  onUndo,
}: TProps) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drawingRef = useRef(false);
  const startRef = useRef<TImageDrawPoint | null>(null);
  const pointsRef = useRef<TImageDrawPoint[]>([]);
  const [active, setActive] = useState(false);
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(galleryIndex);
  const [box, setBox] = useState({ w: 1, h: 1 });
  const [zoomBox, setZoomBox] = useState({ w: 1, h: 1 });
  const zoomImgRef = useRef<HTMLImageElement | null>(null);
  const gallery = gallerySrcs?.filter(Boolean) || [];
  const zoomSources = gallery.length ? gallery : [src];
  const zoomSrc = zoomSources[zoomIndex] || src;
  const showZoomDrawings = zoomSrc === src;
  const [tool, setTool] = useState<TImageDrawTool>("pen");
  const [color, setColor] = useState(IMAGE_DRAW_COLORS[0]);
  const [width, setWidth] = useState(4);
  const [draft, setDraft] = useState<TImageDrawObject | null>(null);

  const objects = useMemo(
    () => (draft ? [...state.objects, draft] : state.objects),
    [draft, state.objects],
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const rect = svg.getBoundingClientRect();
      const w = rect.width || 1;
      const h = rect.height || 1;
      setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    const observer = new ResizeObserver(schedule);
    observer.observe(svg);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomed(false);
      if (event.key === "ArrowRight" && zoomSources.length > 1) {
        setZoomIndex((value) => (value + 1) % zoomSources.length);
      }
      if (event.key === "ArrowLeft" && zoomSources.length > 1) {
        setZoomIndex(
          (value) => (value - 1 + zoomSources.length) % zoomSources.length,
        );
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [zoomed, zoomSources.length]);

  useEffect(() => {
    if (!zoomed) return;
    const img = zoomImgRef.current;
    if (!img) return;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const rect = img.getBoundingClientRect();
      const w = rect.width || 1;
      const h = rect.height || 1;
      setZoomBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    const observer = new ResizeObserver(schedule);
    observer.observe(img);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [zoomed, zoomSrc]);

  const finishShape = useCallback(
    (end: TImageDrawPoint) => {
      const start = startRef.current;
      if (!start) return;
      if (tool === "pen") {
        const points = pointsRef.current;
        if (points.length) {
          onUpsert({
            id: newImageDrawId(),
            author,
            type: "path",
            color,
            width,
            points,
          });
        }
      } else if (tool !== "eraser") {
        onUpsert({
          id: newImageDrawId(),
          author,
          type: tool,
          color,
          width,
          x: start.x,
          y: start.y,
          w: end.x - start.x,
          h: end.y - start.y,
          x2: end.x,
          y2: end.y,
        });
      }
      startRef.current = null;
      pointsRef.current = [];
      setDraft(null);
    },
    [author, color, onUpsert, tool, width],
  );

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!canDraw || !active || !svgRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    svgRef.current.setPointerCapture(event.pointerId);
    const point = toNorm(event, svgRef.current);
    drawingRef.current = true;
    setDrawing(true);
    startRef.current = point;
    if (tool === "eraser") {
      const hit = [...state.objects]
        .reverse()
        .find((object) => hitTestImageDrawObject(object, point.x, point.y));
      if (hit) onDelete(hit.id);
      return;
    }
    if (tool === "pen") {
      pointsRef.current = [point];
      setDraft({
        id: "draft",
        author,
        type: "path",
        color,
        width,
        points: [point],
      });
    }
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current || !svgRef.current || !startRef.current) return;
    const point = toNorm(event, svgRef.current);
    if (tool === "eraser") {
      const hit = [...state.objects]
        .reverse()
        .find((object) => hitTestImageDrawObject(object, point.x, point.y));
      if (hit) onDelete(hit.id);
      return;
    }
    if (tool === "pen") {
      pointsRef.current = [...pointsRef.current, point];
      setDraft({
        id: "draft",
        author,
        type: "path",
        color,
        width,
        points: pointsRef.current,
      });
      return;
    }
    const start = startRef.current;
    setDraft({
      id: "draft",
      author,
      type: tool,
      color,
      width,
      x: start.x,
      y: start.y,
      w: point.x - start.x,
      h: point.y - start.y,
      x2: point.x,
      y2: point.y,
    });
  };

  const onPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current || !svgRef.current) return;
    drawingRef.current = false;
    setDrawing(false);
    const point = toNorm(event, svgRef.current);
    finishShape(point);
  };

  return (
    <div className="w-full">
      <div className="relative w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className={imgClass} draggable={false} />
        <svg
          ref={svgRef}
          viewBox="0 0 1 1"
          preserveAspectRatio="none"
          className={`absolute inset-0 h-full w-full ${
            canDraw && active ? "cursor-crosshair touch-none" : "pointer-events-none"
          }`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {objects.map((object) => renderObject(object, box))}
        </svg>
      </div>
      <div
        className={`mt-3 flex items-center gap-3 ${
          canDraw ? "justify-between" : "justify-end"
        }`}
      >
        {canDraw && (
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-bold text-[#3F28C6] shadow"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              if (!active) {
                setActive(true);
                setToolbarOpen(true);
                return;
              }
              if (!toolbarOpen) {
                setToolbarOpen(true);
                return;
              }
              setActive(false);
              setToolbarOpen(false);
            }}
            aria-label="draw"
          >
            ✎
          </button>
        )}
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-bold text-[#3F28C6] shadow"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            setZoomIndex(
              Math.max(0, Math.min(zoomSources.length - 1, galleryIndex)),
            );
            setZoomed(true);
          }}
          aria-label="zoom"
        >
          ⤢
        </button>
      </div>
      {canDraw && active && toolbarOpen && !drawing && (
        <div
          className="mt-2 flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-white p-2 shadow"
          onPointerDown={(event) => event.stopPropagation()}
        >
          {(
            [
              ["pen", "imageDraw.pen"],
              ["eraser", "imageDraw.eraser"],
              ["rect", "imageDraw.rect"],
              ["ellipse", "imageDraw.ellipse"],
              ["line", "imageDraw.line"],
              ["arrow", "imageDraw.arrow"],
            ] as Array<[TImageDrawTool, string]>
          ).map(([id, key]) => (
            <button
              key={id}
              type="button"
              className={`rounded-md px-2 py-1 text-xs font-semibold ${
                tool === id ? "bg-[#3F28C6] text-white" : "bg-neutral-100"
              }`}
              onClick={() => {
                setTool(id);
                setToolbarOpen(false);
              }}
            >
              <T k={key} />
            </button>
          ))}
          {IMAGE_DRAW_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              className={`h-5 w-5 rounded-full border ${
                color === swatch ? "border-black" : "border-neutral-300"
              }`}
              style={{ backgroundColor: swatch }}
              onClick={() => setColor(swatch)}
            />
          ))}
          <input
            type="range"
            min={2}
            max={16}
            value={width}
            onChange={(event) => setWidth(Number(event.target.value))}
            className="w-20"
          />
          <button
            type="button"
            className="rounded-md bg-neutral-100 px-2 py-1 text-xs font-semibold"
            onClick={onUndo}
          >
            <T k="imageDraw.undo" />
          </button>
          <button
            type="button"
            className="rounded-md bg-neutral-100 px-2 py-1 text-xs font-semibold"
            onClick={onClear}
          >
            <T k="imageDraw.clear" />
          </button>
        </div>
      )}
      {zoomed &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-4"
            onClick={() => setZoomed(false)}
            aria-label="close zoom"
            role="button"
          >
            {zoomSources.length > 1 && (
              <>
                <button
                  type="button"
                  className="absolute left-3 top-1/2 z-[1] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-xl font-bold text-[#3F28C6] shadow"
                  onClick={(event) => {
                    event.stopPropagation();
                    setZoomIndex(
                      (value) =>
                        (value - 1 + zoomSources.length) % zoomSources.length,
                    );
                  }}
                  aria-label="previous image"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="absolute right-3 top-1/2 z-[1] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-xl font-bold text-[#3F28C6] shadow"
                  onClick={(event) => {
                    event.stopPropagation();
                    setZoomIndex((value) => (value + 1) % zoomSources.length);
                  }}
                  aria-label="next image"
                >
                  ›
                </button>
              </>
            )}
            <div
              className="relative max-h-[92vh] max-w-[96vw]"
              onClick={(event) => event.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={zoomImgRef}
                src={zoomSrc}
                alt={alt}
                className="max-h-[92vh] max-w-[96vw] object-contain"
              />
              {showZoomDrawings && (
                <svg
                  viewBox="0 0 1 1"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  {state.objects.map((object) => renderObject(object, zoomBox))}
                </svg>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
