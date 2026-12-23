import { NextRequest } from "next/server";
import {
  glitchtipEnvelopeUrlWithQuery,
  glitchtipProductionFallbackUrl,
  glitchtipSentryAuthHeader,
  isAllowedSentryEnvelope,
  parseSentryEnvelope,
} from "@/lib/sentryTunnel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const parsed = parseSentryEnvelope(body);
  if (!isAllowedSentryEnvelope(parsed) || !parsed) {
    return new Response("Invalid envelope", { status: 400 });
  }

  const search = req.nextUrl.search;
  const targets = [
    glitchtipEnvelopeUrlWithQuery(parsed.projectId, parsed.publicKey, search),
  ];
  if (process.env.NODE_ENV === "production") {
    targets.unshift(
      glitchtipProductionFallbackUrl(parsed.projectId, parsed.publicKey, search),
    );
  }

  try {
    let upstream: Response | null = null;
    let lastError: unknown;
    for (const target of targets) {
      try {
        const headers: Record<string, string> = {
          "Content-Type":
            req.headers.get("content-type") || "text/plain;charset=UTF-8",
          "X-Sentry-Auth": glitchtipSentryAuthHeader(parsed.publicKey),
        };
        if (target.startsWith("http://127.0.0.1:8000")) {
          headers.Host = "errors.2easyeng.ru";
        }
        upstream = await fetch(target, {
          method: "POST",
          headers,
          body,
        });
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!upstream) throw lastError;

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return new Response("GlitchTip unavailable", { status: 502 });
  }
}
