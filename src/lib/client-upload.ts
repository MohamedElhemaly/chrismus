import type { AdminPayload, MediaSlot } from "@/lib/types";

async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const safeName = file.name.replace(/\.[^.]+$/, ".jpg");
          resolve(new File([blob], safeName, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function uploadTenantMedia(
  slug: string,
  slot: MediaSlot,
  file: File,
  caption = "",
  skipCompress = false
): Promise<{ url: string; data: AdminPayload }> {
  const isPhoto = slot !== "voice" && slot !== "music";
  const prepared = isPhoto && !skipCompress ? await compressImageIfNeeded(file) : file;

  const formData = new FormData();
  formData.append("slot", slot);
  formData.append("caption", caption);
  formData.append("file", prepared);

  const res = await fetch(`/api/t/${encodeURIComponent(slug)}/admin/photos`, {
    method: "POST",
    body: formData,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || "مش قادر أحفظ، جرّب تاني") as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return { url: json.url as string, data: json.data as AdminPayload };
}
