import { context, propagation } from "@opentelemetry/api";
import { getOrCreateSessionId } from "./session";

export const injectTraceHeaders = (headers: Headers) => {
  const sessionId = getOrCreateSessionId();
  if (sessionId) headers.set("X-Session-Id", sessionId);
  propagation.inject(context.active(), headers, {
    set(carrier, key, value) {
      carrier.set(key, String(value));
    },
  });
};
