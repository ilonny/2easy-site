const ALLOWED_PROJECT_IDS = new Set(["2"]);
const ALLOWED_PUBLIC_KEYS = new Set([
  "8c7681b1428f4f0d871af239199d293b",
  "8c7681b1-428f-4f0d-871a-f239199d293b",
]);

export type TParsedEnvelope = {
  projectId: string;
  publicKey: string;
};

export const parseSentryEnvelope = (body: string): TParsedEnvelope | null => {
  const firstLine = body.split("\n")[0]?.trim();
  if (!firstLine) return null;
  try {
    const header = JSON.parse(firstLine) as { dsn?: string };
    if (!header.dsn) return null;
    const dsn = new URL(header.dsn);
    const projectId = dsn.pathname.replace(/^\//, "");
    const publicKey = decodeURIComponent(dsn.username || "");
    if (!projectId || !publicKey) return null;
    return { projectId, publicKey };
  } catch {
    return null;
  }
};

export const isAllowedSentryEnvelope = (parsed: TParsedEnvelope | null) =>
  Boolean(
    parsed &&
      ALLOWED_PROJECT_IDS.has(parsed.projectId) &&
      ALLOWED_PUBLIC_KEYS.has(parsed.publicKey),
  );

export const glitchtipEnvelopeUrl = (projectId: string) => {
  const base = (
    process.env.GLITCHTIP_INTERNAL_URL ||
    (process.env.NODE_ENV === "production"
      ? "http://127.0.0.1:8000"
      : process.env.SENTRY_URL || "https://errors.2easyeng.ru")
  ).replace(/\/$/, "");
  return `${base}/api/${projectId}/envelope/`;
};

const searchWithValidatedSentryKey = (search: string, publicKey: string) => {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(raw);
  params.set("sentry_key", publicKey);
  return `?${params.toString()}`;
};

export const glitchtipEnvelopeUrlWithQuery = (
  projectId: string,
  publicKey: string,
  search: string,
) => `${glitchtipEnvelopeUrl(projectId)}${searchWithValidatedSentryKey(search, publicKey)}`;

export const glitchtipProductionFallbackUrl = (
  projectId: string,
  publicKey: string,
  search: string,
) =>
  `http://127.0.0.1:8000/api/${projectId}/envelope/${searchWithValidatedSentryKey(search, publicKey)}`;

export const glitchtipSentryAuthHeader = (publicKey: string) =>
  `Sentry sentry_version=7, sentry_key=${publicKey}`;
