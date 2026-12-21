import crypto from "crypto";
import { put } from "@vercel/blob";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";

export type StorageProvider = "vercel-blob" | "cloudinary" | "database";

export function detectStorageProvider(): StorageProvider {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return "vercel-blob";
  }
  if (
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
    process.env.CLOUDINARY_API_KEY?.trim() &&
    process.env.CLOUDINARY_API_SECRET?.trim()
  ) {
    return "cloudinary";
  }
  return "database";
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "upload";
}

async function uploadToCloudinary(
  buffer: Buffer,
  mimeType: string,
  filename: string
): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME!.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "zeko-christmas-gift";
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  const resourceType = mimeType.startsWith("audio/") ? "video" : "image";
  const form = new FormData();
  const uint8 = new Uint8Array(buffer);
  form.append("file", new Blob([uint8], { type: mimeType }), sanitizeFilename(filename));
  form.append("api_key", apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    {
      method: "POST",
      body: form,
    }
  );
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Cloudinary upload failed: ${errText.slice(0, 200)}`);
  }
  const json = (await response.json()) as { secure_url?: string };
  if (!json.secure_url) {
    throw new Error("Cloudinary upload did not return a secure_url");
  }
  return json.secure_url;
}

export async function storeMediaFile(
  buffer: Buffer,
  mimeType: string,
  filename: string
): Promise<{ url: string; provider: StorageProvider }> {
  const provider = detectStorageProvider();
  const safeName = sanitizeFilename(filename);

  if (provider === "vercel-blob") {
    const blob = await put(`gift/${Date.now()}-${safeName}`, buffer, {
      access: "public",
      contentType: mimeType,
    });
    return { url: blob.url, provider };
  }

  if (provider === "cloudinary") {
    const url = await uploadToCloudinary(buffer, mimeType, safeName);
    return { url, provider };
  }

  // Zero-config database fallback served via /api/media/[id] (supports Range for audio)
  const id = crypto.randomUUID();
  await db.insert(mediaAssets).values({
    id,
    mimeType,
    filename: safeName,
    sizeBytes: buffer.byteLength,
    dataBase64: buffer.toString("base64"),
    createdAt: new Date().toISOString(),
  });
  return { url: `/api/media/${id}`, provider };
}
