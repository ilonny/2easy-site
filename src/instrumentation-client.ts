import * as Sentry from "@sentry/nextjs";
import { sentryInitOptions } from "./lib/sentry";

Sentry.init({
  ...sentryInitOptions,
  tunnel: "/monitoring",
});

void import("./lib/otel/browser").then(({ initBrowserOtel }) => {
  initBrowserOtel();
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
