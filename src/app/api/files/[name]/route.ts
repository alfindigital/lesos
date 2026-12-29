import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { uploads } from "@/modules/db/schema";

// Nama file hasil upload: img_<nanoid 12>.<jpg|png|webp> (lihat api/upload)
const SAFE_NAME = /^img_[A-Za-z0-9_-]{12}\.(jpg|png|webp)$/;

// Tipe diambil dari ekstensi, bukan dari kolom content_type yang dulu diisi pengirim.
const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const ext = SAFE_NAME.exec(name)?.[1];
  if (!ext) return new Response("Not found", { status: 404 });

  const rows = await db.select().from(uploads).where(eq(uploads.name, name)).limit(1);
  const file = rows[0];
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "content-type": CONTENT_TYPES[ext],
      "x-content-type-options": "nosniff",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
