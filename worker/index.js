/* Cloudflare Worker entry: Static Assets + Secret-gated Private Dataset API + Security Headers */

const CSP_VALUE = [
  "default-src 'self'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const BASE_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": CSP_VALUE,
};

async function timingSafeSecretEqual(provided, expected) {
  if (!provided || !expected || typeof provided !== "string" || typeof expected !== "string") {
    return false;
  }
  const enc = new TextEncoder();
  const [hA, hB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(provided)),
    crypto.subtle.digest("SHA-256", enc.encode(expected)),
  ]);
  const a = new Uint8Array(hA);
  const b = new Uint8Array(hB);
  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(a, b);
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function jsonResponse(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      ...BASE_SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

function cacheHeaderForPath(pathname) {
  if (pathname.startsWith("/assets/vendor/")) {
    return "public, max-age=31536000, immutable";
  }
  if (pathname.startsWith("/assets/js/") || pathname.startsWith("/assets/css/")) {
    return "public, max-age=3600, stale-while-revalidate=86400";
  }
  if (pathname.startsWith("/data/")) {
    return "public, max-age=0, must-revalidate";
  }
  return "public, max-age=300, must-revalidate";
}

function withHeaders(response, pathname) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(BASE_SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", cacheHeaderForPath(pathname));
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (
      pathname.startsWith("/data/private") ||
      pathname.startsWith("/worker") ||
      pathname === "/_headers"
    ) {
      return new Response("Not Found", {
        status: 404,
        headers: { ...BASE_SECURITY_HEADERS, "Cache-Control": "no-store" },
      });
    }

    if (pathname === "/api/private-data") {
      if (request.method !== "POST") {
        return jsonResponse({ error: "Method Not Allowed" }, 405, { Allow: "POST" });
      }
      if (!env || !env.PRIVATE_DATA_SECRET || !env.PRIVATE_DATA_KV) {
        return jsonResponse(
          { error: "Server chưa cấu hình PRIVATE_DATA_SECRET hoặc PRIVATE_DATA_KV." },
          503
        );
      }
      const provided = request.headers.get("X-Access-Secret") || "";
      const ok = await timingSafeSecretEqual(provided, env.PRIVATE_DATA_SECRET);
      if (!ok) {
        return jsonResponse({ error: "Unauthorized" }, 401);
      }
      const rawBundle = await env.PRIVATE_DATA_KV.get("hk2_private_bundle", "text");
      if (!rawBundle) {
        return jsonResponse({ error: "Chưa nạp hk2_private_bundle trong KV." }, 404);
      }
      return new Response(rawBundle, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store, private",
          ...BASE_SECURITY_HEADERS,
        },
      });
    }

    if (!env || !env.ASSETS) {
      return new Response("Static assets binding missing", {
        status: 500,
        headers: BASE_SECURITY_HEADERS,
      });
    }
    const assetRes = await env.ASSETS.fetch(request);
    return withHeaders(assetRes, pathname);
  },
};
