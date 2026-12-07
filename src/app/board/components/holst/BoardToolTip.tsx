"use client";

import { getBoardFlyoutHost } from "@/app/board/utils/boardChromePortal";
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useState,
  type FC,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";

type TProps = {
  content: ReactNode;
  children: ReactElement;
  placement?: "right" | "left" | "top" | "bottom";
  isDisabled?: boolean;
};

type TPos = { top: number; left: number };

/**
 * Portaled hover tip so left-rail overflow does not clip labels.
 * Hover/focus only — hide on press so tool clicks do not leave a stuck tip.
 */
export const BoardToolTip: FC<TProps> = ({
  content,
  children,
  placement = "right",
  isDisabled = false,
}) => {
  const tipId = useId();
  const [pos, setPos] = useState<TPos | null>(null);
  const child = Children.only(children);

  const hide = useCallback(() => setPos(null), []);

  useEffect(() => {
    if (isDisabled) {
      setPos(null);
    }
  }, [isDisabled]);

  const show = useCallback(
    (event: SyntheticEvent<HTMLElement>) => {
      if (isDisabled || !content) {
        return;
      }
      // Skip on coarse pointers — flyouts/labels cover naming there.
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(hover: none)").matches
      ) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      const gap = 10;
      let top = rect.top + rect.height / 2;
      let left = rect.right + gap;
      if (placement === "bottom") {
        top = rect.bottom + gap;
        left = rect.left + rect.width / 2;
      } else if (placement === "top") {
        top = rect.top - gap;
        left = rect.left + rect.width / 2;
      } else if (placement === "left") {
        top = rect.top + rect.height / 2;
        left = rect.left - gap;
      }
      setPos({ top, left });
    },
    [content, isDisabled, placement],
  );

  if (!isValidElement(child)) {
    return children;
  }

  type TChildProps = {
    title?: string;
    onMouseEnter?: (event: MouseEvent<HTMLElement>) => void;
    onMouseLeave?: (event: MouseEvent<HTMLElement>) => void;
    onFocus?: (event: FocusEvent<HTMLElement>) => void;
    onBlur?: (event: FocusEvent<HTMLElement>) => void;
    onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  };
  const childProps = child.props as TChildProps;

  if (isDisabled) {
    return cloneElement(child as ReactElement, {
      title: undefined,
    });
  }

  const trigger = cloneElement(child as ReactElement, {
    title: undefined,
    "aria-describedby": pos ? tipId : undefined,
    onMouseEnter: (event: MouseEvent<HTMLElement>) => {
      show(event);
      childProps.onMouseEnter?.(event);
    },
    onMouseLeave: (event: MouseEvent<HTMLElement>) => {
      hide();
      childProps.onMouseLeave?.(event);
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      show(event);
      childProps.onFocus?.(event);
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      hide();
      childProps.onBlur?.(event);
    },
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      hide();
      childProps.onPointerDown?.(event);
    },
  });

  return (
    <>
      {trigger}
      {pos && typeof document !== "undefined"
        ? createPortal(
            <div
              id={tipId}
              role="tooltip"
              style={{
                position: "fixed",
                top: pos.top,
                left: pos.left,
                transform:
                  placement === "right"
                    ? "translateY(-50%)"
                    : placement === "left"
                      ? "translate(-100%, -50%)"
                      : placement === "top"
                        ? "translate(-50%, -100%)"
                        : "translateX(-50%)",
                zIndex: 200,
                padding: "5px 9px",
                borderRadius: 8,
                background: "#1f1f29",
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
                lineHeight: 1.2,
                whiteSpace: "nowrap",
                pointerEvents: "none",
                boxShadow: "0 4px 14px rgba(16, 24, 40, 0.18)",
              }}
            >
              {content}
            </div>,
            getBoardFlyoutHost(),
          )
        : null}
    </>
  );
};
