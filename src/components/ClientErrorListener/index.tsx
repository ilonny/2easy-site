"use client";

import { useEffect } from "react";
import { reportClientError } from "@/utils/reportClientError";

const INGEST_PATH = "/client-errors";

const containsIngestPath = (value: unknown): boolean =>
  typeof value === "string" && value.includes(INGEST_PATH);

const textOf = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (value instanceof Error) {
    return `${value.name}\n${value.message}\n${value.stack || ""}`;
  }
  if (value == null) return "";
  try {
    return String(value);
  } catch {
    return "";
  }
};

const isIngestFailure = (...values: unknown[]): boolean =>
  values.some(
    (value) => containsIngestPath(value) || containsIngestPath(textOf(value)),
  );

const coerceMessage = (value: unknown, fallback: string): string => {
  if (typeof value === "string" && value.trim()) return value;
  if (value == null) return fallback;
  try {
    const text = String(value).trim();
    return text || fallback;
  } catch {
    return fallback;
  }
};

export const ClientErrorListener = () => {
  useEffect(() => {
    const onWindowError = (event: ErrorEvent) => {
      try {
        const error = event.error;
        if (isIngestFailure(event.filename, event.message, error)) return;

        if (error instanceof Error) {
          reportClientError({
            message: error.message || event.message,
            stack: error.stack,
            name: error.name,
            source: "window-error",
          });
          return;
        }

        reportClientError({
          message:
            coerceMessage(event.message, "") ||
            coerceMessage(error, "Client error"),
          source: "window-error",
        });
      } catch {
        // never throw from the listener
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      try {
        const reason = event.reason;
        if (isIngestFailure(reason)) return;

        if (reason instanceof Error) {
          reportClientError({
            message: reason.message || "Unhandled rejection",
            stack: reason.stack,
            name: reason.name,
            source: "unhandledrejection",
          });
          return;
        }

        reportClientError({
          message: coerceMessage(reason, "Unhandled rejection"),
          source: "unhandledrejection",
        });
      } catch {
        // never throw from the listener
      }
    };

    window.addEventListener("error", onWindowError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    return () => {
      window.removeEventListener("error", onWindowError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
};
