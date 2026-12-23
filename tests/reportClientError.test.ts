import assert from "node:assert/strict";
import test, { afterEach, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import {
  buildClientErrorPayload,
  buildWindowErrorLocationStack,
  clientErrorDedupeKey,
  CLIENT_ERROR_MAX_BODY_BYTES,
  flushReportClientError,
  hasUsableErrorStack,
  isBrowserExtensionOrigin,
  isDuplicateClientError,
  isExtensionOriginSentryEvent,
  reportClientError,
  resetReportClientErrorState,
  truncateClientErrorPayload,
  type TReportClientErrorDeps,
} from "../src/utils/reportClientError.ts";

type FetchCall = {
  url: string;
  init: RequestInit;
};

const PAGE_URL = "https://2easyeng.com/lesson_plans";
const API_URL = "https://api.example.test/api";

const installWindow = (href = PAGE_URL) => {
  (globalThis as { window?: unknown }).window = {
    location: { href },
  };
};

const uninstallWindow = () => {
  delete (globalThis as { window?: unknown }).window;
};

const waitFor = async (predicate: () => boolean, ticks = 50) => {
  for (let i = 0; i < ticks; i += 1) {
    if (predicate()) return;
    await Promise.resolve();
  }
};

const jsonBody = (call: FetchCall) =>
  JSON.parse(String(call.init.body)) as Record<string, unknown>;

const headerMap = (call: FetchCall) => {
  const headers = call.init.headers;
  if (!headers || Array.isArray(headers) || headers instanceof Headers) {
    return {};
  }
  return headers as Record<string, string>;
};

const createHarness = (
  overrides: Partial<TReportClientErrorDeps> & {
    fetchImpl?: typeof fetch;
  } = {},
) => {
  const calls: FetchCall[] = [];
  let now = 1_000_000;
  const fetchImpl =
    overrides.fetchImpl ??
    (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return { ok: true, status: 200 } as Response;
    });

  const deps: TReportClientErrorDeps = {
    fetch: ("fetch" in overrides ? overrides.fetch : fetchImpl) as typeof fetch,
    now: () => now,
    getApiUrl: () => API_URL,
    getToken: () => null,
    getPageUrl: () =>
      typeof window !== "undefined" ? window.location.href : PAGE_URL,
    ...overrides,
    fetch: ("fetch" in overrides ? overrides.fetch : fetchImpl) as typeof fetch,
  };

  return {
    calls,
    deps,
    setNow: (value: number) => {
      now = value;
    },
    advance: (ms: number) => {
      now += ms;
    },
  };
};

beforeEach(() => {
  installWindow();
  resetReportClientErrorState();
});

afterEach(() => {
  resetReportClientErrorState();
  uninstallWindow();
});

test("payload requires a non-empty message and fills the fallback", () => {
  assert.equal(buildClientErrorPayload({}).message, "Client error");
  assert.equal(
    buildClientErrorPayload({ message: "   " }).message,
    "Client error",
  );
  assert.equal(
    buildClientErrorPayload({ message: "", name: "TypeError" }).message,
    "TypeError",
  );
  assert.equal(
    buildClientErrorPayload({ message: "  boom  " }).message,
    "boom",
  );
});

test("payload includes optional fields when provided", () => {
  const payload = buildClientErrorPayload(
    {
      message: "boom",
      stack: "stack-line",
      name: "TypeError",
      digest: "abc123",
      source: "error-boundary",
      componentStack: "in Foo",
    },
    PAGE_URL,
  );
  assert.deepEqual(payload, {
    message: "boom",
    stack: "stack-line",
    name: "TypeError",
    digest: "abc123",
    source: "error-boundary",
    url: PAGE_URL,
    componentStack: "in Foo",
  });
});

test("payload omits empty optional fields", () => {
  const payload = buildClientErrorPayload(
    {
      message: "boom",
      stack: "  ",
      name: "",
      digest: undefined,
      source: "not-a-source",
      componentStack: "",
    },
    PAGE_URL,
  );
  assert.deepEqual(payload, {
    message: "boom",
    url: PAGE_URL,
  });
});

test("dedupe key uses message, stack, and url", () => {
  assert.equal(
    clientErrorDedupeKey({
      message: "boom",
      stack: "stack-line",
      url: PAGE_URL,
    }),
    `boom\nstack-line\n${PAGE_URL}`,
  );
  assert.equal(
    isDuplicateClientError("k", 1500, 1000, 5000),
    true,
  );
  assert.equal(
    isDuplicateClientError("k", 6000, 1000, 5000),
    false,
  );
});

test("guest POST omits Authorization and uses keepalive", async () => {
  const harness = createHarness();
  reportClientError(
    {
      message: "boom",
      stack: "stack-line",
      name: "Error",
      source: "app-error",
    },
    harness.deps,
  );
  await flushReportClientError();

  assert.equal(harness.calls.length, 1);
  const call = harness.calls[0];
  assert.equal(call.url, `${API_URL}/client-errors`);
  assert.equal(call.init.method, "POST");
  assert.equal(call.init.keepalive, true);
  const headers = headerMap(call);
  assert.equal(headers["Content-Type"], "application/json");
  assert.equal("Authorization" in headers, false);
  assert.deepEqual(jsonBody(call), {
    message: "boom",
    stack: "stack-line",
    name: "Error",
    source: "app-error",
    url: PAGE_URL,
  });
});

test("token present sends Authorization Bearer", async () => {
  const harness = createHarness({
    getToken: () => "secret-token",
  });
  reportClientError({ message: "boom" }, harness.deps);
  await flushReportClientError();

  assert.equal(harness.calls.length, 1);
  assert.equal(
    headerMap(harness.calls[0]).Authorization,
    "Bearer secret-token",
  );
});

test("empty token is treated as a guest", async () => {
  const harness = createHarness({
    getToken: () => "   ",
  });
  reportClientError({ message: "boom" }, harness.deps);
  await flushReportClientError();
  assert.equal("Authorization" in headerMap(harness.calls[0]), false);
});

test("identical message+stack+url within 5s is skipped", async () => {
  const harness = createHarness();
  const input = { message: "boom", stack: "stack-line" };
  reportClientError(input, harness.deps);
  await flushReportClientError();
  reportClientError({ ...input, source: "window-error" }, harness.deps);
  await flushReportClientError();
  assert.equal(harness.calls.length, 1);

  harness.advance(5000);
  reportClientError(input, harness.deps);
  await flushReportClientError();
  assert.equal(harness.calls.length, 2);
});

test("a different page url is a new event", async () => {
  const harness = createHarness();
  reportClientError({ message: "boom", stack: "stack-line" }, harness.deps);
  await flushReportClientError();

  installWindow("https://2easyeng.com/login");
  reportClientError({ message: "boom", stack: "stack-line" }, harness.deps);
  await flushReportClientError();
  assert.equal(harness.calls.length, 2);
  assert.equal(jsonBody(harness.calls[1]).url, "https://2easyeng.com/login");
});

test("fetch reject, throw, or non-OK does not throw", async () => {
  const rejectHarness = createHarness({
    fetchImpl: (async () => {
      throw new Error("network");
    }) as typeof fetch,
  });
  assert.doesNotThrow(() => {
    reportClientError({ message: "reject-case" }, rejectHarness.deps);
  });
  await flushReportClientError();

  resetReportClientErrorState();
  const throwBeacons: Array<{ url: string; data: BodyInit }> = [];
  const throwHarness = createHarness({
    fetch: (() => {
      throw new Error("sync");
    }) as typeof fetch,
    sendBeacon: (url, data) => {
      throwBeacons.push({ url, data });
      return true;
    },
  });
  assert.doesNotThrow(() => {
    reportClientError({ message: "throw-case" }, throwHarness.deps);
  });
  await flushReportClientError();
  assert.equal(throwBeacons.length, 1);
  assert.equal(throwBeacons[0].url, `${API_URL}/client-errors`);

  resetReportClientErrorState();
  const statusHarness = createHarness({
    fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
      statusHarness.calls.push({ url: String(url), init: init ?? {} });
      return { ok: false, status: 500 } as Response;
    }) as typeof fetch,
  });
  assert.doesNotThrow(() => {
    reportClientError({ message: "status-case" }, statusHarness.deps);
  });
  await flushReportClientError();
  assert.equal(statusHarness.calls.length, 1);
});

test("missing fetch falls back to sendBeacon", async () => {
  const beacons: Array<{ url: string; data: BodyInit }> = [];
  const harness = createHarness({
    fetch: undefined,
    sendBeacon: (url, data) => {
      beacons.push({ url, data });
      return true;
    },
  });
  const originalFetch = globalThis.fetch;
  // @ts-expect-error test override
  globalThis.fetch = undefined;
  try {
    reportClientError({ message: "beacon-case" }, harness.deps);
    await flushReportClientError();
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(beacons.length, 1);
  assert.equal(beacons[0].url, `${API_URL}/client-errors`);
});

test("ingest URL and in-flight guard do not recurse", async () => {
  const harness = createHarness();
  reportClientError(
    { message: "Failed to fetch /api/client-errors" },
    harness.deps,
  );
  await flushReportClientError();
  reportClientError(
    { message: "boom", stack: "POST /client-errors failed" },
    harness.deps,
  );
  await flushReportClientError();
  assert.equal(harness.calls.length, 0);

  let release: (() => void) | undefined;
  const pending = new Promise<Response>((resolve) => {
    release = () => resolve({ ok: true, status: 200 } as Response);
  });
  const inflightHarness = createHarness({
    fetchImpl: (async (url: string | URL | Request, init?: RequestInit) => {
      inflightHarness.calls.push({ url: String(url), init: init ?? {} });
      reportClientError({ message: "nested" }, inflightHarness.deps);
      return pending;
    }) as typeof fetch,
  });

  reportClientError({ message: "first" }, inflightHarness.deps);
  await waitFor(() => inflightHarness.calls.length === 1);
  reportClientError({ message: "second" }, inflightHarness.deps);
  assert.equal(inflightHarness.calls.length, 1);
  release?.();
  await flushReportClientError();
  assert.equal(inflightHarness.calls.length, 1);
});

test("oversized strings are truncated under 64 KiB", async () => {
  const harness = createHarness();
  reportClientError(
    {
      message: "m".repeat(10_000),
      stack: "s".repeat(80_000),
      componentStack: "c".repeat(20_000),
      name: "n".repeat(1_000),
      digest: "d".repeat(1_000),
      source: "global-error",
    },
    harness.deps,
  );
  await flushReportClientError();

  assert.equal(harness.calls.length, 1);
  const body = String(harness.calls[0].init.body);
  assert.ok(new TextEncoder().encode(body).length <= CLIENT_ERROR_MAX_BODY_BYTES);
  const parsed = JSON.parse(body) as Record<string, string>;
  assert.equal(parsed.message.length, 4000);
  assert.equal(parsed.stack.length, 32000);
  assert.equal(parsed.componentStack.length, 8000);
  assert.equal(parsed.name.length, 255);
  assert.equal(parsed.digest.length, 255);
  assert.ok((parsed.url || "").length <= 1024);
});

test("stringify failure skips send and does not throw", async () => {
  const harness = createHarness();
  const original = JSON.stringify;
  JSON.stringify = () => {
    throw new Error("stringify failed");
  };
  try {
    assert.equal(
      truncateClientErrorPayload({ message: "boom" }),
      null,
    );
    assert.doesNotThrow(() => {
      reportClientError({ message: "boom" }, harness.deps);
    });
    await flushReportClientError();
  } finally {
    JSON.stringify = original;
  }
  assert.equal(harness.calls.length, 0);
});

test("SSR / missing window does not send", async () => {
  const harness = createHarness();
  uninstallWindow();
  assert.doesNotThrow(() => {
    reportClientError({ message: "ssr" }, harness.deps);
  });
  await flushReportClientError();
  assert.equal(harness.calls.length, 0);
});

test("reporter source does not statically import the JSX api module", async () => {
  const source = readFileSync(
    new URL("../src/utils/reportClientError.ts", import.meta.url),
    "utf8",
  );
  assert.equal(source.includes('from "@/api"'), false);
  assert.equal(source.includes("from '@/api'"), false);
  assert.match(source, /import\("@\/api"\)/);
});

const readOwned = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const EXTENSION_STACKS = [
  "Error: boom\n    at chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/executors/200.js:1:1",
  "Error: boom\n    at moz-extension://bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/content.js:2:3",
  "Error: boom\n    at safari-extension://cccccccc-cccc-cccc-cccc-cccccccccccc/script.js:4:5",
  "Error: boom\n    at safari-web-extension://dddddddd-dddd-dddd-dddd-dddddddddddd/background.js:6:7",
  "Error: boom\n    at CHROME-EXTENSION://eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/scripts/inpage.js:8:9",
];

test("extension origin matches stack or filename URL schemes only", () => {
  for (const stack of EXTENSION_STACKS) {
    assert.equal(isBrowserExtensionOrigin(stack), true);
  }
  assert.equal(
    isBrowserExtensionOrigin(
      "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/scripts/inpage.js",
    ),
    true,
  );
  assert.equal(isBrowserExtensionOrigin("M_ID is not defined"), false);
  assert.equal(isBrowserExtensionOrigin("MetaMask encountered an error"), false);
  assert.equal(
    isBrowserExtensionOrigin("failed to load chrome-extension helper"),
    false,
  );
  assert.equal(
    isBrowserExtensionOrigin(
      "ChunkLoadError: Loading chunk 328 failed.\n    at loadChunk (https://2easyeng.com/_next/static/chunks/328.js:1:1)",
    ),
    false,
  );
  assert.equal(isBrowserExtensionOrigin(""), false);
  assert.equal(isBrowserExtensionOrigin(undefined), false);
});

test("extension-scheme stacks are not POSTed", async () => {
  const harness = createHarness();
  for (const stack of EXTENSION_STACKS) {
    reportClientError(
      {
        message: "extension crash",
        stack,
        source: "window-error",
      },
      harness.deps,
    );
    await flushReportClientError();
  }
  assert.equal(harness.calls.length, 0);
});

test("first-party errors still POST even when the message mentions an extension", async () => {
  const harness = createHarness();
  const firstParty = [
    {
      message: "M_ID is not defined",
      stack: "ReferenceError: M_ID is not defined\n    at https://2easyeng.com/_next/static/chunks/app.js:10:2",
      name: "ReferenceError",
    },
    {
      message: "MetaMask is not a product error here",
      stack: "Error: MetaMask is not a product error here\n    at https://2easyeng.com/lesson_plans:1:1",
      name: "Error",
    },
    {
      message: "failed to load chrome-extension helper",
      stack: "Error: failed to load chrome-extension helper\n    at https://2easyeng.com/_next/static/chunks/app.js:3:4",
      name: "Error",
    },
    {
      message: "Loading chunk 328 failed.",
      stack: "ChunkLoadError: Loading chunk 328 failed.\n    at loadChunk",
      name: "ChunkLoadError",
    },
    {
      message: "ResizeObserver loop completed with undelivered notifications.",
      name: "Error",
    },
    {
      message: "Unexpected token '{'",
      stack: "SyntaxError: Unexpected token '{'\n    at https://2easyeng.com/_next/static/chunks/missing.js:1:1",
      name: "SyntaxError",
    },
    {
      message: "The operation is not supported.",
      stack: "NotSupportedError: The operation is not supported.\n    at play@[native code]",
      name: "NotSupportedError",
    },
  ];

  for (const input of firstParty) {
    reportClientError({ ...input, source: "window-error" }, harness.deps);
    await flushReportClientError();
  }

  assert.equal(harness.calls.length, firstParty.length);
  assert.equal(jsonBody(harness.calls[0]).message, "M_ID is not defined");
  assert.equal(jsonBody(harness.calls[3]).name, "ChunkLoadError");
  assert.equal(
    jsonBody(harness.calls[4]).message,
    "ResizeObserver loop completed with undelivered notifications.",
  );
  assert.equal(jsonBody(harness.calls[5]).name, "SyntaxError");
  assert.equal(jsonBody(harness.calls[6]).name, "NotSupportedError");
});

test("window location stack omits missing filename lineno colno parts", () => {
  assert.equal(
    buildWindowErrorLocationStack(
      "https://2easyeng.com/_next/static/chunks/app.js",
      12,
      34,
    ),
    "https://2easyeng.com/_next/static/chunks/app.js:12:34",
  );
  assert.equal(
    buildWindowErrorLocationStack("https://2easyeng.com/app.js", 12),
    "https://2easyeng.com/app.js:12",
  );
  assert.equal(
    buildWindowErrorLocationStack("https://2easyeng.com/app.js"),
    "https://2easyeng.com/app.js",
  );
  assert.equal(buildWindowErrorLocationStack("", undefined, undefined), undefined);
  const empty = new Error("Unexpected token '{'");
  empty.stack = "";
  assert.equal(hasUsableErrorStack(empty), false);
  assert.equal(hasUsableErrorStack(new Error("boom")), true);
});

test("Safari-style window location stack is POSTed for first-party SyntaxError", async () => {
  const harness = createHarness();
  const stack = buildWindowErrorLocationStack(
    "https://2easyeng.com/_next/static/chunks/missing.js",
    1,
    1,
  );
  reportClientError(
    {
      message: "Unexpected token '{'",
      stack,
      name: "SyntaxError",
      source: "window-error",
    },
    harness.deps,
  );
  await flushReportClientError();
  assert.equal(harness.calls.length, 1);
  assert.equal(
    jsonBody(harness.calls[0]).stack,
    "https://2easyeng.com/_next/static/chunks/missing.js:1:1",
  );
});

test("listener skips extension filename or stack and keeps ingest guard", () => {
  const listenerSource = readOwned("src/components/ClientErrorListener/index.tsx");
  const reporterSource = readOwned("src/utils/reportClientError.ts");
  const sentrySource = readOwned("src/lib/sentry.ts");

  assert.match(listenerSource, /isBrowserExtensionOrigin\(event\.filename\)/);
  assert.match(listenerSource, /isBrowserExtensionOrigin\(errorStack\)/);
  assert.match(listenerSource, /isBrowserExtensionOrigin\(reasonStack\)/);
  assert.match(listenerSource, /buildWindowErrorLocationStack/);
  assert.match(listenerSource, /event\.lineno/);
  assert.match(listenerSource, /event\.colno/);
  assert.match(listenerSource, /isIngestFailure\(event\.filename, event\.message, error\)/);
  assert.match(listenerSource, /isIngestFailure\(reason\)/);
  assert.doesNotMatch(listenerSource, /M_ID/);
  assert.doesNotMatch(listenerSource, /MetaMask/);
  assert.doesNotMatch(reporterSource, /M_ID/);
  assert.doesNotMatch(reporterSource, /MetaMask/);
  assert.match(reporterSource, /isBrowserExtensionOrigin\(input\.stack\)/);
  assert.match(reporterSource, /frame\?\.filename/);
  assert.match(reporterSource, /frame\?\.abs_path/);
  assert.match(sentrySource, /isExtensionOriginSentryEvent/);
  assert.match(sentrySource, /return null/);
  assert.doesNotMatch(sentrySource, /M_ID/);
  assert.doesNotMatch(sentrySource, /MetaMask/);
  assert.doesNotMatch(sentrySource, /event\.message/);
});

test("Sentry drop uses extension frames and keeps first-party events", () => {
  const extensionEvent = {
    exception: {
      values: [
        {
          type: "Error",
          value: "boom",
          stacktrace: {
            frames: [
              {
                filename:
                  "chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/scripts/inpage.js",
              },
            ],
          },
        },
      ],
    },
  };
  const firstPartyEvent = {
    exception: {
      values: [
        {
          type: "ChunkLoadError",
          value: "Loading chunk 328 failed.",
          stacktrace: {
            frames: [
              {
                filename: "https://2easyeng.com/_next/static/chunks/328.js",
              },
            ],
          },
        },
      ],
    },
  };
  const messageOnlyEvent = {
    exception: {
      values: [
        {
          type: "ReferenceError",
          value: "M_ID is not defined",
          stacktrace: {
            frames: [
              {
                filename: "https://2easyeng.com/_next/static/chunks/app.js",
              },
            ],
          },
        },
      ],
    },
  };

  assert.equal(isExtensionOriginSentryEvent(extensionEvent), true);
  assert.equal(isExtensionOriginSentryEvent(firstPartyEvent), false);
  assert.equal(isExtensionOriginSentryEvent(messageOnlyEvent), false);
  assert.equal(
    isExtensionOriginSentryEvent(
      firstPartyEvent,
      Object.assign(new Error("M_ID is not defined"), {
        stack:
          "ReferenceError: M_ID is not defined\n    at https://2easyeng.com/app.js:1:1",
      }),
    ),
    false,
  );

  const extensionError = new Error("boom");
  extensionError.stack =
    "Error: boom\n    at moz-extension://bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb/content.js:1:1";
  assert.equal(
    isExtensionOriginSentryEvent(firstPartyEvent, extensionError),
    true,
  );
  assert.equal(
    isExtensionOriginSentryEvent({
      exception: {
        values: [
          {
            stacktrace: {
              frames: [
                {
                  abs_path:
                    "safari-web-extension://dddddddd-dddd-dddd-dddd-dddddddddddd/background.js",
                },
              ],
            },
          },
        ],
      },
    }),
    true,
  );
});
