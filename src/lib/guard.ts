async function matches(header: string, password: string) {
  const basic = /^Basic +([A-Za-z0-9+/]+=*)$/i.exec(header);
  if (!basic) return false;
  let credentials: string;
  try {
    credentials = atob(basic[1]);
  } catch {
    return false;
  }
  const separator = credentials.indexOf(":");
  if (separator < 0) return false;

  const supplied = Uint8Array.from(credentials.slice(separator + 1), c => c.charCodeAt(0));
  const [actual, expected] = await Promise.all([
    crypto.subtle.digest("SHA-256", supplied),
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(password)),
  ]);
  const a = new Uint8Array(actual);
  const b = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

export async function guard(req: Request, password: string, demo: string, mode: string) {
  const path = new URL(req.url).pathname;
  if (demo === "1" || /^\/r\/[^/]+\/?$/.test(path) ||
      /^\/(?:_next\/static|icons|uploads|api\/files)\//.test(path) ||
      ["/_next/image", "/manifest.json", "/og.png", "/favicon.ico"].includes(path)) return;

  // Browser ikut mengirim sandi yang diingat, jadi kiriman dari situs lain ditolak.
  if (!["GET", "HEAD"].includes(req.method) && req.headers.get("sec-fetch-site") === "cross-site") {
    return new Response("Kiriman dari situs lain ditolak.", { status: 403 });
  }

  if (!password) {
    if (mode === "development") return;
    return new Response("Setel LES_OS_PASSWORD dulu.", { status: 503 });
  }
  if (!await matches(req.headers.get("authorization") || "", password)) {
    return new Response("Masukkan sandi guru.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Les-OS", charset="UTF-8"' },
    });
  }
}
