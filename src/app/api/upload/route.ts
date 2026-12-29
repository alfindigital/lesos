import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { uploadFile } from "@/lib/storage";
import { detectImageType, MAX_UPLOAD_BYTES, readLimitedBody, tooLarge } from "@/lib/upload-guard";

// Rute ini terbuka tanpa login: hanya foto yang diterima, supaya tidak bisa dipakai menaruh halaman web.
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req: Request) {
  try {
    const body = await readLimitedBody(req);
    if (!body) return tooLarge();
    const formData = await new Response(body, {
      headers: { "content-type": req.headers.get("content-type") ?? "" },
    }).formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const ext = EXTENSIONS[file.type];
    if (!ext) {
      return NextResponse.json({ error: "Hanya foto JPG, PNG, atau WebP" }, { status: 415 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Berkas kosong" }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) return tooLarge();

    const buffer = Buffer.from(await file.arrayBuffer());
    if (detectImageType(buffer) !== file.type) {
      return NextResponse.json({ error: "Isi berkas bukan foto yang sesuai jenisnya" }, { status: 415 });
    }

    const fileName = `img_${nanoid(12)}.${ext}`;
    const result = await uploadFile(buffer, fileName, file.type);

    return NextResponse.json(
      { url: result.url, fileName: result.fileName, provider: result.storageProvider },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
