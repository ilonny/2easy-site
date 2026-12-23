export const CLIENT_ERROR_SOURCES = [
  "app-error",
  "global-error",
  "error-boundary",
  "window-error",
  "unhandledrejection",
] as const;

export type TClientErrorSource = (typeof CLIENT_ERROR_SOURCES)[number];

export type TReportClientErrorInput = {
  message?: unknown;
  stack?: unknown;
  name?: unknown;
  digest?: unknown;
  source?: unknown;
  url?: unknown;
  componentStack?: unknown;
};

export type TClientErrorPayload = {
  message: string;
  stack?: string;
  name?: string;
  digest?: string;
  source?: TClientErrorSource;
  url?: string;
  componentStack?: string;
};

export type TReportClientErrorDeps = {
  fetch?: typeof fetch;
  now?: () => number;
  getApiUrl?: () => string | Promise<string>;
  getToken?: () => string | null | undefined;
  sendBeacon?: (url: string, data: BodyInit) => boolean;
  getPageUrl?: () => string;
};

export const CLIENT_ERROR_DEDUPE_MS = 5000;
export const CLIENT_ERROR_MAX_BODY_BYTES = 64 * 1024;

const FIELD_CAPS = {
  message: 4000,
  stack: 32000,
  componentStack: 8000,
  url: 1024,
  digest: 255,
  name: 255,
} as const;

const INGEST_MARKERS = ["/api/client-errors", "/client-errors"] as const;

export const BROWSER_EXTENSION_URL_SCHEMES = [
  "chrome-extension://",
  "moz-extension://",
  "safari-extension://",
  "safari-web-extension://",
] as const;

let reporting = false;
let inFlight: Promise<void> = Promise.resolve();
const recentKeys = new Map<string, number>();

const isClientErrorSource = (value: string): value is TClientErrorSource =>
  (CLIENT_ERROR_SOURCES as readonly string[]).includes(value);

const asTrimmedString = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

const truncateChars = (value: string, max: number): string =>
  value.length > max ? value.slice(0, max) : value;

const utf8Bytes = (value: string): number => {
  try {
    return new TextEncoder().encode(value).length;
  } catch {
    return value.length;
  }
};

const containsIngestMarker = (value: unknown): boolean => {
  if (typeof value !== "string" || !value) return false;
  return INGEST_MARKERS.some((marker) => value.includes(marker));
};

const readPageUrl = (deps?: TReportClientErrorDeps): string => {
  try {
    if (deps?.getPageUrl) return deps.getPageUrl();
    if (typeof window !== "undefined") return window.location.href;
  } catch {
    // ignore
  }
  return "";
};

export const clientErrorDedupeKey = (payload: {
  message: string;
  stack?: string;
  url?: string;
}): string => `${payload.message}\n${payload.stack || ""}\n${payload.url || ""}`;

export const isDuplicateClientError = (
  key: string,
  now: number,
  lastSentAt: number | undefined,
  windowMs: number = CLIENT_ERROR_DEDUPE_MS,
): boolean => {
  if (lastSentAt == null) return false;
  return now - lastSentAt < windowMs;
};

export const isIngestRelatedClientError = (
  input: TReportClientErrorInput,
): boolean =>
  containsIngestMarker(input.message) ||
  containsIngestMarker(input.stack) ||
  containsIngestMarker(input.name) ||
  containsIngestMarker(input.url);

export const isBrowserExtensionOrigin = (value: unknown): boolean => {
  if (typeof value !== "string" || !value) return false;
  const lower = value.toLowerCase();
  return BROWSER_EXTENSION_URL_SCHEMES.some((scheme) => lower.includes(scheme));
};

export const hasUsableErrorStack = (error: unknown): error is Error =>
  error instanceof Error &&
  typeof error.stack === "string" &&
  Boolean(error.stack.trim());

export const buildWindowErrorLocationStack = (
  filename?: unknown,
  lineno?: unknown,
  colno?: unknown,
): string | undefined => {
  const parts: string[] = [];
  if (typeof filename === "string" && filename.trim()) {
    parts.push(filename.trim());
  }
  if (typeof lineno === "number" && Number.isFinite(lineno)) {
    parts.push(String(lineno));
  }
  if (typeof colno === "number" && Number.isFinite(colno)) {
    parts.push(String(colno));
  }
  return parts.length ? parts.join(":") : undefined;
};

type TSentryFrame = {
  filename?: string;
  abs_path?: string;
};

type TSentryStacktrace = {
  frames?: TSentryFrame[];
};

type TSentryLikeEvent = {
  exception?: {
    values?: Array<{
      stacktrace?: TSentryStacktrace;
    }>;
  };
  threads?: {
    values?: Array<{
      stacktrace?: TSentryStacktrace;
    }>;
  };
};

const frameIsExtensionOrigin = (frame: TSentryFrame | undefined): boolean =>
  isBrowserExtensionOrigin(frame?.filename) ||
  isBrowserExtensionOrigin(frame?.abs_path);

const stacktraceIsExtensionOrigin = (
  stacktrace: TSentryStacktrace | undefined,
): boolean =>
  Boolean(stacktrace?.frames?.some((frame) => frameIsExtensionOrigin(frame)));

export const isExtensionOriginSentryEvent = (
  event: TSentryLikeEvent,
  originalException?: unknown,
): boolean => {
  for (const value of event.exception?.values ?? []) {
    if (stacktraceIsExtensionOrigin(value.stacktrace)) return true;
  }

  for (const thread of event.threads?.values ?? []) {
    if (stacktraceIsExtensionOrigin(thread.stacktrace)) return true;
  }

  if (originalException instanceof Error) {
    return isBrowserExtensionOrigin(originalException.stack);
  }

  return false;
};

export const buildClientErrorPayload = (
  input: TReportClientErrorInput,
  pageUrl?: string,
): TClientErrorPayload => {
  const name = asTrimmedString(input.name);
  const message =
    asTrimmedString(input.message) || name || "Client error";

  const payload: TClientErrorPayload = { message };

  const stack = asTrimmedString(input.stack);
  if (stack) payload.stack = stack;
  if (name) payload.name = name;

  const digest = asTrimmedString(input.digest);
  if (digest) payload.digest = digest;

  const source = asTrimmedString(input.source);
  if (source && isClientErrorSource(source)) payload.source = source;

  const url = asTrimmedString(pageUrl) || asTrimmedString(input.url);
  if (url) payload.url = url;

  const componentStack = asTrimmedString(input.componentStack);
  if (componentStack) payload.componentStack = componentStack;

  return payload;
};

const shrinkField = (
  payload: TClientErrorPayload,
  field: "stack" | "componentStack" | "message" | "url",
): boolean => {
  const current = payload[field];
  if (!current) return false;
  if (field === "message" && current.length <= 1) return false;
  const nextLength = Math.max(
    field === "message" ? 1 : 0,
    Math.floor(current.length / 2),
  );
  if (nextLength >= current.length) return false;
  const next = current.slice(0, nextLength);
  if (!next) {
    delete payload[field];
    return true;
  }
  payload[field] = next;
  return true;
};

export const truncateClientErrorPayload = (
  payload: TClientErrorPayload,
): { payload: TClientErrorPayload; body: string } | null => {
  try {
    const truncated: TClientErrorPayload = {
      message: truncateChars(payload.message, FIELD_CAPS.message),
    };
    if (payload.stack) {
      truncated.stack = truncateChars(payload.stack, FIELD_CAPS.stack);
    }
    if (payload.name) {
      truncated.name = truncateChars(payload.name, FIELD_CAPS.name);
    }
    if (payload.digest) {
      truncated.digest = truncateChars(payload.digest, FIELD_CAPS.digest);
    }
    if (payload.source) truncated.source = payload.source;
    if (payload.url) {
      truncated.url = truncateChars(payload.url, FIELD_CAPS.url);
    }
    if (payload.componentStack) {
      truncated.componentStack = truncateChars(
        payload.componentStack,
        FIELD_CAPS.componentStack,
      );
    }

    let body = JSON.stringify(truncated);
    let guard = 0;
    while (
      utf8Bytes(body) > CLIENT_ERROR_MAX_BODY_BYTES &&
      guard < 32
    ) {
      const shrunk =
        shrinkField(truncated, "stack") ||
        shrinkField(truncated, "componentStack") ||
        shrinkField(truncated, "url") ||
        shrinkField(truncated, "message");
      if (!shrunk) return null;
      body = JSON.stringify(truncated);
      guard += 1;
    }

    if (utf8Bytes(body) > CLIENT_ERROR_MAX_BODY_BYTES) return null;
    if (!truncated.message.trim()) return null;
    return { payload: truncated, body };
  } catch {
    return null;
  }
};

const pruneRecentKeys = (now: number) => {
  for (const [key, sentAt] of recentKeys) {
    if (now - sentAt >= CLIENT_ERROR_DEDUPE_MS) recentKeys.delete(key);
  }
};

const resolveApiUrl = async (
  deps: TReportClientErrorDeps,
): Promise<string | null> => {
  try {
    if (deps.getApiUrl) {
      const value = await deps.getApiUrl();
      return typeof value === "string" && value.trim()
        ? value.replace(/\/$/, "")
        : null;
    }
    const api = (await import("@/api")) as { getApiUrl?: () => string };
    const value = api.getApiUrl?.();
    return typeof value === "string" && value.trim()
      ? value.replace(/\/$/, "")
      : null;
  } catch {
    return null;
  }
};

const resolveToken = async (
  deps: TReportClientErrorDeps,
): Promise<string | null> => {
  try {
    if (deps.getToken) {
      const token = deps.getToken();
      return typeof token === "string" && token.trim() ? token : null;
    }
    const auth = (await import("@/auth/utils")) as {
      getTokenFromLocalStorage?: () => string | null;
    };
    const token = auth.getTokenFromLocalStorage?.();
    return typeof token === "string" && token.trim() ? token : null;
  } catch {
    try {
      if (typeof localStorage === "undefined") return null;
      const token = localStorage.getItem("token");
      return typeof token === "string" && token.trim() ? token : null;
    } catch {
      return null;
    }
  }
};

const sendBeaconFallback = (
  url: string,
  body: string,
  deps: TReportClientErrorDeps,
): void => {
  try {
    const beacon =
      deps.sendBeacon ||
      (typeof navigator !== "undefined" &&
      typeof navigator.sendBeacon === "function"
        ? navigator.sendBeacon.bind(navigator)
        : null);
    if (!beacon) return;
    const blob = new Blob([body], { type: "application/json" });
    beacon(url, blob);
  } catch {
    // ignore beacon failures
  }
};

const postClientError = async (
  ingestUrl: string,
  body: string,
  token: string | null,
  deps: TReportClientErrorDeps,
): Promise<void> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const fetchFn = deps.fetch ?? (typeof fetch === "function" ? fetch : undefined);

  if (typeof fetchFn === "function") {
    let pending: Promise<unknown>;
    try {
      pending = fetchFn(ingestUrl, {
        method: "POST",
        headers,
        body,
        keepalive: true,
      });
    } catch {
      sendBeaconFallback(ingestUrl, body, deps);
      return;
    }
    try {
      await pending;
    } catch {
      // swallow fetch rejection
    }
    return;
  }

  sendBeaconFallback(ingestUrl, body, deps);
};

const sendReport = async (
  input: TReportClientErrorInput,
  deps: TReportClientErrorDeps,
): Promise<void> => {
  const pageUrl = readPageUrl(deps);
  const payload = buildClientErrorPayload(input, pageUrl);
  const truncated = truncateClientErrorPayload(payload);
  if (!truncated) return;

  const now = deps.now ? deps.now() : Date.now();
  pruneRecentKeys(now);
  const key = clientErrorDedupeKey(truncated.payload);
  if (isDuplicateClientError(key, now, recentKeys.get(key))) return;
  recentKeys.set(key, now);

  const apiUrl = await resolveApiUrl(deps);
  if (!apiUrl) return;
  const ingestUrl = `${apiUrl}/client-errors`;
  const token = await resolveToken(deps);
  await postClientError(ingestUrl, truncated.body, token, deps);
};

export const resetReportClientErrorState = (): void => {
  reporting = false;
  inFlight = Promise.resolve();
  recentKeys.clear();
};

export const flushReportClientError = (): Promise<void> => inFlight;

export const reportClientError = (
  input: TReportClientErrorInput = {},
  deps: TReportClientErrorDeps = {},
): void => {
  try {
    if (typeof window === "undefined") return;
    if (reporting) return;
    if (isIngestRelatedClientError(input)) return;
    if (isBrowserExtensionOrigin(input.stack)) return;

    reporting = true;
    inFlight = sendReport(input, deps)
      .catch(() => {
        // swallow
      })
      .finally(() => {
        reporting = false;
      });
  } catch {
    reporting = false;
  }
};
