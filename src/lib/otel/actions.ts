"use client";

import { trace } from "@opentelemetry/api";
import { getOrCreateSessionId } from "./session";
import { getOtelUser } from "./user";

export const traceUserAction = (
  name: string,
  attrs?: Record<string, string>,
) => {
  try {
    const tracer = trace.getTracer("2easy-site");
    const span = tracer.startSpan(`user.action ${name}`);
    const user = getOtelUser();
    span.setAttribute("session.id", getOrCreateSessionId());
    if (user?.id) span.setAttribute("enduser.id", user.id);
    if (user?.login) span.setAttribute("enduser.login", user.login);
    if (user?.role) span.setAttribute("enduser.role", user.role);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        span.setAttribute(key, value);
      }
    }
    span.end();
  } catch {
    // Tracing must not break UI.
  }
};
