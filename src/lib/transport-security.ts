export const MAX_API_BODY_BYTES = 65_536;

/** Bound streamed bodies too; Content-Length alone is not trustworthy. */
export async function validateApiRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/public/")) return null;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !local) return Response.json({ error: "https_required" }, { status: 400 });
  if (url.search.length > 8192) return Response.json({ error: "request_too_large" }, { status: 414 });
  const length = request.headers.get("content-length");
  if (length && Number(length) > MAX_API_BODY_BYTES) return Response.json({ error: "request_too_large" }, { status: 413 });
  if (!request.body) return null;
  const reader = request.clone().body?.getReader();
  if (!reader) return null;
  const deadline = Date.now() + 10_000;
  let size = 0;
  try {
    while (true) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const next = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), Math.max(1, deadline - Date.now())); }),
      ]).finally(() => { if (timer) clearTimeout(timer); });
      if (next.done) return null;
      size += next.value.byteLength;
      if (size > MAX_API_BODY_BYTES) return Response.json({ error: "request_too_large" }, { status: 413 });
    }
  } catch { return Response.json({ error: "invalid_request" }, { status: 408 }); }
  finally { void reader.cancel().catch(() => {}); }
}

export function secureResponse(response: Response, request: Request): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Request-ID", crypto.randomUUID());
  if (new URL(request.url).protocol === "https:") headers.set("Strict-Transport-Security", "max-age=31536000");
  if (new URL(request.url).pathname.startsWith("/api/") || new URL(request.url).pathname.startsWith("/_serverFn/")) headers.set("Cache-Control", "no-store");
  if (headers.get("content-type")?.includes("text/html")) {
    headers.set("X-Frame-Options", "DENY");
    headers.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}