import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { uploadFile } from "@/lib/storage";

// Rute ini terbuka tanpa login: hanya foto yang diterima, supaya tidak bisa dipakai menaruh halaman web.
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const ext = EXTENSIONS[file.type];
    if (!ext) {
      return NextResponse.json({ error: "Hanya foto JPG, PNG, atau WebP" }, { status: 415 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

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
