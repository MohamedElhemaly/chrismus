export interface ShareCardInput {
  yearText: string;
  heroTitle: string;
  fromName: string;
  toName: string;
  photoUrl: string;
  link: string;
}

const W = 1080;
const H = 1350;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderShareCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("NO_CANVAS");

  await document.fonts.ready;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#2B070C");
  bg.addColorStop(0.45, "#4A0F16");
  bg.addColorStop(1, "#1B0508");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#D8B26A";
  ctx.lineWidth = 4;
  roundRect(ctx, 40, 40, W - 80, H - 80, 36);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.direction = "rtl";

  ctx.fillStyle = "#F1DCA6";
  ctx.font = "700 40px 'Cairo', sans-serif";
  ctx.fillText(input.yearText, W / 2, 168);

  ctx.fillStyle = "#F6EBD7";
  ctx.font = "400 88px 'Great Vibes', 'Playfair Display', cursive";
  ctx.fillText(input.heroTitle, W / 2, 286);

  const img = await loadImage(input.photoUrl);
  const frameX = 170;
  const frameY = 360;
  const frameW = W - 340;
  const frameH = 640;
  roundRect(ctx, frameX, frameY, frameW, frameH, 28);
  ctx.save();
  ctx.clip();
  if (img) {
    const scale = Math.max(frameW / img.width, frameH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, frameX + (frameW - dw) / 2, frameY + (frameH - dh) / 2, dw, dh);
  } else {
    const fallback = ctx.createLinearGradient(frameX, frameY, frameX + frameW, frameY + frameH);
    fallback.addColorStop(0, "#6E1A24");
    fallback.addColorStop(1, "#B9903F");
    ctx.fillStyle = fallback;
    ctx.fillRect(frameX, frameY, frameW, frameH);
  }
  ctx.restore();
  ctx.strokeStyle = "#D8B26A";
  ctx.lineWidth = 6;
  roundRect(ctx, frameX, frameY, frameW, frameH, 28);
  ctx.stroke();

  const names = [input.fromName, input.toName].filter(Boolean).join(" و ");
  ctx.fillStyle = "#F6EBD7";
  ctx.font = "700 40px 'Cairo', sans-serif";
  if (names) ctx.fillText(names, W / 2, 1090);

  ctx.fillStyle = "rgba(246,235,215,.66)";
  ctx.font = "400 26px 'Cairo', sans-serif";
  ctx.fillText(input.link.replace(/^https?:\/\//, ""), W / 2, 1160);

  ctx.fillStyle = "#D8B26A";
  ctx.fillRect(W / 2 - 60, 1010, 120, 2);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("NO_BLOB"))),
      "image/jpeg",
      0.92
    );
  });
}
