import * as Sentry from "@sentry/nextjs";
import { sentryInitOptions } from "./lib/sentry";

Sentry.init({
  ...sentryInitOptions,
  dsn: process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN),
});
