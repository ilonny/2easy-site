import * as Sentry from "@sentry/nextjs";
import { isExtensionOriginSentryEvent } from "@/utils/reportClientError";

const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "authorization",
  "access_token",
  "refresh_token",
]);

export { isExtensionOriginSentryEvent };

export const scrubSentryEvent = <T extends Sentry.Event>(event: T): T => {
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    if (event.request.headers) {
      const headers: Record<string, string> = {};
      for (const [key, value] of Object.entries(event.request.headers)) {
        headers[key] = SENSITIVE_KEYS.has(key.toLowerCase())
          ? "[REDACTED]"
          : String(value);
      }
      event.request.headers = headers;
    }
  }
  if (event.user) {
    event.user = { id: event.user.id };
  }
  return event;
};

export const sentryInitOptions = {
  dsn:
    process.env.NEXT_PUBLIC_SENTRY_DSN ||
    process.env.SENTRY_DSN ||
    "https://8c7681b1428f4f0d871af239199d293b@errors.2easyeng.ru/2",
  enabled: true,
  environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV,
  tracesSampleRate: 0,
  skipOpenTelemetrySetup: true,
  sendDefaultPii: false,
  beforeSend(
    event: Sentry.ErrorEvent,
    hint?: { originalException?: unknown },
  ) {
    if (isExtensionOriginSentryEvent(event, hint?.originalException)) {
      return null;
    }
    return scrubSentryEvent(event);
  },
};

export const setSentryUser = (profile?: {
  id?: number;
  studentId?: number;
  isStudent?: boolean;
}) => {
  if (profile?.studentId || profile?.isStudent) {
    const id = profile.studentId || profile.id;
    Sentry.setUser(id ? { id: `student:${id}` } : null);
    Sentry.setTag("role", "student");
    return;
  }
  if (profile?.id) {
    Sentry.setUser({ id: `user:${profile.id}` });
    Sentry.setTag("role", "teacher");
    return;
  }
  Sentry.setUser(null);
};

export const captureClientError = (
  error: unknown,
  context?: Record<string, string | number | undefined>,
) => {
  Sentry.withScope((scope) => {
    scope.setTag("surface", "web");
    if (context) {
      for (const [key, value] of Object.entries(context)) {
        if (value !== undefined) scope.setExtra(key, value);
      }
    }
    Sentry.captureException(
      error instanceof Error ? error : new Error(String(error)),
    );
  });
};
