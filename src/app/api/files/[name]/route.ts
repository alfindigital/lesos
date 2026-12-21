import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { uploads } from "@/modules/db/schema";

// Nama file hasil upload: img_<nanoid 12>.<jpg|png|webp> (lihat api/upload)
const SAFE_NAME = /^img_[A-Za-z0-9_-]{12}\.(jpg|png|webp)$/;

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!SAFE_NAME.test(name)) return new Response("Not found", { status: 404 });

  const rows = await db.select().from(uploads).where(eq(uploads.name, name)).limit(1);
  const file = rows[0];
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "content-type": file.contentType,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
