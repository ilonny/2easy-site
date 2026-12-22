"use client";

import { ZoneContextManager } from "@opentelemetry/context-zone";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { registerInstrumentations } from "@opentelemetry/instrumentation";
import { DocumentLoadInstrumentation } from "@opentelemetry/instrumentation-document-load";
import { FetchInstrumentation } from "@opentelemetry/instrumentation-fetch";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base";
import { WebTracerProvider } from "@opentelemetry/sdk-trace-web";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";
import { getApiUrl } from "@/api";
import { getOrCreateSessionId } from "./session";
import { getOtelUser } from "./user";

let started = false;

const ingestBase = () => `${getApiUrl()}/otel`;

export { traceUserAction } from "./actions";
import { traceUserAction } from "./actions";

export const initBrowserOtel = () => {
  if (started || typeof window === "undefined") return;
  started = true;

  const provider = new WebTracerProvider({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: "2easy-site",
    }),
    spanProcessors: [
      new BatchSpanProcessor(
        new OTLPTraceExporter({
          url: `${ingestBase()}/v1/traces`,
        }),
      ),
    ],
  });

  provider.register({
    contextManager: new ZoneContextManager(),
  });

  registerInstrumentations({
    instrumentations: [
      new DocumentLoadInstrumentation(),
      new FetchInstrumentation({
        propagateTraceHeaderCorsUrls: /.*/,
        ignoreUrls: [/\/api\/otel\//],
        clearTimingResources: true,
        applyCustomAttributesOnSpan: (span) => {
          const user = getOtelUser();
          span.setAttribute("session.id", getOrCreateSessionId());
          if (user?.id) span.setAttribute("enduser.id", user.id);
          if (user?.login) span.setAttribute("enduser.login", user.login);
        },
      }),
    ],
  });

  const clickHandler = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    const el = target?.closest?.("button,a,[role='button']") as HTMLElement | null;
    if (!el) return;
    const label = (
      el.getAttribute("aria-label") ||
      el.textContent ||
      el.tagName
    )
      .trim()
      .slice(0, 80);
    if (!label) return;
    traceUserAction("click", { "ui.label": label });
  };
  window.addEventListener("click", clickHandler, true);

  const pushState = history.pushState.bind(history);
  history.pushState = (...args) => {
    pushState(...args);
    traceUserAction("navigation", { "page.path": window.location.pathname });
  };
  window.addEventListener("popstate", () => {
    traceUserAction("navigation", { "page.path": window.location.pathname });
  });
};
