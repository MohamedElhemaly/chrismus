import { NextRequest, NextResponse } from "next/server";
import { getPublicMediaById } from "@/lib/media";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const asset = await getPublicMediaById(id);

    // Missing asset, orphan (tenant_id IS NULL), or non-live tenant -> 404
    if (!asset) {
      return new NextResponse(null, { status: 404 });
    }

    const cacheControl =
      asset.tenantStatus === "live"
        ? "public, max-age=31536000, immutable"
        : "private, max-age=0, must-revalidate";

    if (asset.isBlob && asset.blobUrl) {
      const rangeHeader = req.headers.get("range");
      const upstream = await fetch(asset.blobUrl, {
        headers: rangeHeader ? { range: rangeHeader } : undefined,
      });
      if (!upstream.ok && upstream.status !== 206) {
        return new NextResponse(null, { status: 404 });
      }
      const headers = new Headers();
      headers.set("Content-Type", asset.mimeType);
      headers.set("Accept-Ranges", "bytes");
      headers.set("Cache-Control", cacheControl);
      const cl = upstream.headers.get("content-length");
      const cr = upstream.headers.get("content-range");
      if (cl) headers.set("Content-Length", cl);
      if (cr) headers.set("Content-Range", cr);
      return new NextResponse(upstream.body, { status: upstream.status, headers });
    }

    const buffer = asset.buffer;
    if (!buffer) {
      return new NextResponse(null, { status: 404 });
    }

    const total = buffer.byteLength;
    const rangeHeader = req.headers.get("range");
    const baseHeaders: Record<string, string> = {
      "Content-Type": asset.mimeType,
      "Accept-Ranges": "bytes",
      "Cache-Control": cacheControl,
    };

    if (rangeHeader) {
      const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${total}` },
          });
        }
        const chunk = buffer.subarray(start, end + 1);
        return new NextResponse(new Uint8Array(chunk), {
          status: 206,
          headers: {
            ...baseHeaders,
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Content-Length": String(chunk.byteLength),
          },
        });
      }
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(total),
      },
    });
  } catch (err) {
    console.error("[media] error:", err);
    return new NextResponse(null, { status: 500 });
  }
}
