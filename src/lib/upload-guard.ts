/** Batas foto 1,5 MB, di bawah maksimum 2 MB per baris D1. */
export const MAX_UPLOAD_BYTES = 1_500_000;
// Ruang untuk pembungkus formulir di sekitar foto.
const MAX_BODY_BYTES = MAX_UPLOAD_BYTES + 10_000;

/** Membaca isi permintaan, atau null begitu melewati batas tanpa membaca sisanya. */
export async function readLimitedBody(req: Request): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(req.headers.get("content-length")) > MAX_BODY_BYTES) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = req.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      void reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export function tooLarge(): Response {
  return Response.json({ error: "Foto terlalu besar (maks 1,5 MB)" }, { status: 413 });
}

/** Jenis foto menurut tanda awal isinya, bukan menurut label dari pengirim. */
export function detectImageType(data: Buffer): string | null {
  const text = (start: number, end: number) => data.toString("latin1", start, end);
  if (text(0, 3) === "\xff\xd8\xff" && data[3] >= 0xc0) return "image/jpeg";
  if (text(0, 8) === "\x89PNG\r\n\x1a\n" && text(12, 16) === "IHDR") return "image/png";
  if (text(0, 4) === "RIFF" && text(8, 15) === "WEBPVP8") return "image/webp";
  return null;
}
