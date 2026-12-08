import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";

function equalSecret(actual: string, expected: string): boolean {
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Read-only, path-bound capability. Rotation of the API key revokes old URLs. */
export function galleryReadUrl(path: string, apiKey?: string): string {
  if (!apiKey) return path;
  const signature = createHmac("sha256", apiKey).update(`gallery-read:${path}`).digest("hex");
  return `${path}?signature=${signature}`;
}

export function authorizeHttp(req: Pick<IncomingMessage, "url" | "method" | "headers">, apiKey?: string): boolean {
  let url: URL;
  try {
    const target = req.url ?? "/";
    if (!target.startsWith("/") || target.startsWith("//") || target.includes("\\")) return false;
    url = new URL(target, "http://localhost");
  } catch {
    return false;
  }
  if (!apiKey) return true;
  // These paths contain random, server-issued capabilities; no listing exists.
  if ((req.method === "GET" || req.method === "HEAD") &&
      (/^\/images\/[a-f0-9-]+$/.test(url.pathname) ||
       /^\/api\/media\/[a-f0-9]+$/.test(url.pathname))) return true;
  if (/^\/api\/uploads\/[a-f0-9]{48}$/.test(url.pathname)) return true;
  const bearer = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (bearer && equalSecret(bearer, apiKey)) return true;
  if (req.method === "GET" && /^\/api\/gallery\/[a-zA-Z0-9_-]+$/.test(url.pathname)) {
    const expected = new URL(galleryReadUrl(url.pathname, apiKey), "http://localhost").searchParams.get("signature")!;
    return equalSecret(url.searchParams.get("signature") ?? "", expected);
  }
  return false;
}
