import { NextRequest, NextResponse } from "next/server";
import { ensureDbReady } from "@/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { storeMediaFile } from "@/lib/storage";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
]);

const MAX_BYTES = 4.2 * 1024 * 1024; // Serverless request body safe ceiling

export async function POST(req: NextRequest) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDbReady();
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded file is empty" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 4.2 MB limit. For large audio, paste a hosted MP3 URL or configure Cloudinary/Vercel Blob." },
        { status: 413 }
      );
    }

    const mimeType = file.type || "application/octet-stream";
    if (!ALLOWED_IMAGE_TYPES.has(mimeType) && !ALLOWED_AUDIO_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${mimeType}. Please upload JPG, PNG, WebP, GIF, MP3, WAV, OGG, or M4A.` },
        { status: 400 }
      );
    }

    const normalizedMime = mimeType === "audio/mp3" ? "audio/mpeg" : mimeType;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { url, provider } = await storeMediaFile(buffer, normalizedMime, file.name);
    return NextResponse.json({ ok: true, url, provider, mimeType: normalizedMime });
  } catch (err) {
    console.error("POST /api/admin/upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
