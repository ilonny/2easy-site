"use client";

import { FC, SVGProps } from "react";

type TIcon = FC<SVGProps<SVGSVGElement>>;

const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

export const IconSelect: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M4 4l7.5 16 1.8-6.7L20 11.5 4 4z" />
  </svg>
);

export const IconHand: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M8 11V7.5a1.5 1.5 0 013 0V11M11 10.5V6.5a1.5 1.5 0 013 0V11M14 10V7.5a1.5 1.5 0 013 0V14c0 3.5-2.5 6-6 6h-1c-2.8 0-5-2-5-5.2V11a1.5 1.5 0 013 0v1" />
  </svg>
);

export const IconSticky: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M6 4h12a2 2 0 012 2v8l-6 6H6a2 2 0 01-2-2V6a2 2 0 012-2z" />
    <path d="M20 14h-6v6" />
  </svg>
);

export const IconShape: TIcon = (props) => (
  <svg {...base} {...props}>
    <rect x="4" y="5" width="16" height="14" rx="2" />
  </svg>
);

export const IconText: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M5 6h14M12 6v12M9 18h6" />
  </svg>
);

export const IconConnector: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M5 17l14-10" />
    <path d="M15 7h4v4" />
  </svg>
);

export const IconPen: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M4 20l4.5-1.2L19 8.3a2.1 2.1 0 00-3-3L5.5 15.8 4 20z" />
  </svg>
);

/** Holst highlighter — wide chisel tip, distinct from IconPen. */
export const IconMarker: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M8.2 16.8L16.6 5.4a1.8 1.8 0 012.6-.2l.6.5a1.8 1.8 0 01.2 2.6L11.4 19.6" />
    <path d="M7.4 17.2l3.6 2.2-4.8 1.4.8-2.2.4-1.4z" />
    <path d="M6 21h8" />
  </svg>
);

export const IconLaser: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M12 3v6" />
    <path d="M9.5 12.5L5 20h14l-4.5-7.5" />
    <circle cx="12" cy="11" r="2.2" />
  </svg>
);

export const IconImage: TIcon = (props) => (
  <svg {...base} {...props}>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M3.5 15.5l4.5-3.5 3.5 2.5 4-4.5 5 5.5" />
  </svg>
);

export const IconEraser: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M15.5 4.5l4 4-9.5 9.5H6l-2.5-2.5L15.5 4.5z" />
    <path d="M5 18h14" />
  </svg>
);

export const IconFrame: TIcon = (props) => (
  <svg {...base} {...props}>
    <rect x="4" y="5" width="16" height="14" rx="1" strokeDasharray="3 2" />
  </svg>
);

/** Curved back arrow — Holst-style undo. */
export const IconUndo: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M9 14H4V9" />
    <path d="M4.5 14A8 8 0 1112 20" />
  </svg>
);

/** Curved forward arrow — Holst-style redo. */
export const IconRedo: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M15 14h5V9" />
    <path d="M19.5 14A8 8 0 1012 20" />
  </svg>
);

export const IconMenu: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const IconZoomIn: TIcon = (props) => (
  <svg {...base} {...props}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16.5 16.5L21 21M8.5 11h5M11 8.5v5" />
  </svg>
);

export const IconZoomOut: TIcon = (props) => (
  <svg {...base} {...props}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16.5 16.5L21 21M8.5 11h5" />
  </svg>
);

export const IconEllipse: TIcon = (props) => (
  <svg {...base} {...props}>
    <ellipse cx="12" cy="12" rx="8" ry="6" />
  </svg>
);

export const IconDiamond: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M12 3.5l8 8.5-8 8.5-8-8.5 8-8.5z" />
  </svg>
);

export const IconLine: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M5 18L19 6" />
  </svg>
);

/** Holst reaction-stamp — thumbs up. */
export const IconReaction: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M7 11v8H4.8A1.8 1.8 0 013 17.2v-4.4A1.8 1.8 0 014.8 11H7z" />
    <path d="M7 19h7.2a2 2 0 001.9-1.4l1.4-4.2A1.6 1.6 0 0016 11h-3.2l.6-2.8a1.8 1.8 0 00-3.5-.9L7 11v8z" />
  </svg>
);

/** Holst stamp — smiley sticker. */
export const IconSticker: TIcon = (props) => (
  <svg {...base} {...props}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.5 10.2h.01M15.5 10.2h.01" />
    <path d="M8.8 14.2c1.1 1.4 2.4 2 3.2 2s2.1-.6 3.2-2" />
  </svg>
);

/** Holst dashboard — templates / layouts. */
export const IconTemplates: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M4 8h16M8 8v12" />
    <rect x="4" y="4" width="16" height="16" rx="2" />
  </svg>
);

/** Holst section — solid frame. */
export const IconSection: TIcon = (props) => (
  <svg {...base} {...props}>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
  </svg>
);

/** Holst comment-plus. */
export const IconComment: TIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M12 19a7.5 7.5 0 10-5.3-2.2L4.5 19.5 7.2 18A7.4 7.4 0 0012 19z" />
    <path d="M12 9v5M9.5 11.5h5" />
  </svg>
);

/** Exercise / interactive task. */
export const IconExercise: TIcon = (props) => (
  <svg {...base} {...props}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M8 9h8M8 12h8M8 15h5" />
  </svg>
);

export const IconPlus: TIcon = (props) => (
  <svg {...base} {...props}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export const IconRoundedRect: TIcon = (props) => (
  <svg {...base} {...props}>
    <rect x="4" y="6" width="16" height="12" rx="4" />
  </svg>
);
