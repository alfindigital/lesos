import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { uploadFile } from "@/lib/storage";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Determine extension
    let ext = "jpg";
    if (file.type.includes("webp")) ext = "webp";
    else if (file.type.includes("png")) ext = "png";

    const fileName = `img_${nanoid(12)}.${ext}`;
    const result = await uploadFile(buffer, fileName, file.type || "image/jpeg");

    return NextResponse.json(
      { url: result.url, fileName: result.fileName, provider: result.storageProvider },
      { status: 201 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
