import { withSentryConfig } from "@sentry/nextjs/config";

const DOCUMENT_CACHE_CONTROL =
  "private, no-cache, no-store, max-age=0, must-revalidate";

const documentCacheHeaders = [
  { key: "Cache-Control", value: DOCUMENT_CACHE_CONTROL },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  transpilePackages: ["@excalidraw/excalidraw"],
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  compiler: {
    removeConsole: true,
  },
  env: {
    BASE_URL: process.env.BASE_URL,
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
  },
  async rewrites() {
    return [
      {
        source: "/boards/:id",
        destination: "/board/:id",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/.well-known/apple-app-site-association",
        headers: [
          { key: "Content-Type", value: "application/json" },
        ],
      },
      {
        source: "/.well-known/assetlinks.json",
        headers: [
          { key: "Content-Type", value: "application/json" },
        ],
      },
      // HTML documents must not be year-cached. Hashed /_next/static assets keep
      // Next.js immutable caching; this matcher excludes those paths.
      {
        source: "/",
        headers: documentCacheHeaders,
      },
      {
        source:
          "/:path((?!api/|_next/static|_next/image|monitoring).*)*",
        headers: documentCacheHeaders,
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG || "2easy",
  project: process.env.SENTRY_PROJECT || "2easy-site",
  sentryUrl: process.env.SENTRY_URL || "https://errors.2easyeng.ru",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  widenClientFileUpload: true,
  hideSourceMaps: true,
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
});
