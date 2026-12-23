"use client";

import { useEffect } from "react";
import {
  flushReportClientError,
  reportClientError,
} from "@/utils/reportClientError";

export const CHUNK_LOAD_RECOVERY_STORAGE_KEY = "2easy.chunkLoadRecovery.reloaded";
export const CHUNK_LOAD_REPORT_FLUSH_MS = 2000;

const NEXT_STATIC_MARKER = "/_next/static/";

type TChunkLoadFailureInput = {
  name?: unknown;
  message?: unknown;
  filename?: unknown;
  stack?: unknown;
};

const asText = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (value == null) return "";
  try {
    return String(value);
  } catch {
    return "";
  }
};

export const isNextStaticFilename = (filename: unknown): boolean => {
  const value = asText(filename);
  if (!value) return false;
  try {
    if (value.includes("://")) {
      return new URL(value).pathname.includes(NEXT_STATIC_MARKER);
    }
  } catch {
    // fall through to substring check
  }
  return value.includes(NEXT_STATIC_MARKER);
};

const isStaticAssetParseOrLoadFailure = (
  name: string,
  message: string,
): boolean => {
  if (name === "SyntaxError") return true;
  if (!name && !message) return true;
  return /Unexpected token|Unexpected end of|Failed to load|Importing a module script failed|Loading CSS chunk/i.test(
    message,
  );
};

export const isChunkLoadFailure = (input: TChunkLoadFailureInput): boolean => {
  const name = asText(input.name);
  const message = asText(input.message);
  if (name === "ChunkLoadError") return true;
  if (/Loading chunk/i.test(message) || /Loading CSS chunk/i.test(message)) {
    return true;
  }
  // Runtime errors from hashed bundles also have a /_next/static filename.
  // Reload only when that static URL failed to load or parse.
  if (
    isNextStaticFilename(input.filename) &&
    isStaticAssetParseOrLoadFailure(name, message)
  ) {
    return true;
  }
  return false;
};

const readSessionFlag = (): boolean => {
  try {
    return sessionStorage.getItem(CHUNK_LOAD_RECOVERY_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

const writeSessionFlag = (): void => {
  try {
    sessionStorage.setItem(CHUNK_LOAD_RECOVERY_STORAGE_KEY, "1");
  } catch {
    // private mode / blocked storage: in-memory guard still prevents a loop
  }
};

const waitForReportFlush = async (): Promise<void> => {
  await Promise.race([
    flushReportClientError(),
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, CHUNK_LOAD_REPORT_FLUSH_MS);
    }),
  ]);
};

export const ChunkLoadRecovery = () => {
  useEffect(() => {
    let reloading = false;

    const recover = async (
      input: TChunkLoadFailureInput & {
        source: "window-error" | "unhandledrejection";
      },
    ) => {
      if (!isChunkLoadFailure(input)) return;

      const name = asText(input.name) || undefined;
      const message =
        asText(input.message) || name || "ChunkLoadError";
      const stack = asText(input.stack) || undefined;

      reportClientError({
        message,
        stack,
        name,
        source: input.source,
      });

      try {
        await waitForReportFlush();
      } catch {
        // still recover after a failed report
      }

      if (reloading || readSessionFlag()) return;
      reloading = true;
      writeSessionFlag();
      window.location.reload();
    };

    const onWindowError = (event: ErrorEvent) => {
      try {
        const error = event.error;
        const target = event.target;
        let filename = event.filename;
        if (!filename && target instanceof HTMLScriptElement) {
          filename = target.src;
        } else if (!filename && target instanceof HTMLLinkElement) {
          filename = target.href;
        }

        void recover({
          name: error instanceof Error ? error.name : undefined,
          message:
            (error instanceof Error ? error.message : "") || event.message,
          filename,
          stack: error instanceof Error ? error.stack : undefined,
          source: "window-error",
        });
      } catch {
        // never throw from the listener
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      try {
        const reason = event.reason;
        if (reason instanceof Error) {
          void recover({
            name: reason.name,
            message: reason.message,
            stack: reason.stack,
            source: "unhandledrejection",
          });
          return;
        }

        void recover({
          message: asText(reason),
          source: "unhandledrejection",
        });
      } catch {
        // never throw from the listener
      }
    };

    window.addEventListener("error", onWindowError, true);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    return () => {
      window.removeEventListener("error", onWindowError, true);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
};
