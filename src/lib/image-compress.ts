// Vercel serverless functions cap the total request body at ~4.5MB — a
// single modern phone camera photo can already exceed that, and this app
// lets customers attach several at once (customization photos, reference
// designs). This shrinks images client-side before upload so requests stay
// well under that limit, whatever their pixel dimensions. Formats the server
// doesn't store (HEIC from iPhones, BMP, GIF, TIFF…) are converted to JPEG
// when the browser can decode them. Falls back to the original file on any
// failure (decode error, older browser) so uploads never break worse than
// before.
const MAX_DIMENSION = 2000;
const SKIP_BELOW_BYTES = 1.5 * 1024 * 1024;
/** Stay comfortably under Vercel's 4.5MB request cap. */
const TARGET_MAX_BYTES = 3.5 * 1024 * 1024;
const QUALITIES = [0.85, 0.75, 0.65, 0.55];
const SERVER_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function looksLikeImage(file: File) {
  return file.type.startsWith("image/") || /\.(heic|heif|bmp|tiff?|gif|jfif)$/i.test(file.name);
}

export async function compressImage(file: File): Promise<File> {
  if (!looksLikeImage(file)) return file;
  const supported = SERVER_TYPES.has(file.type);
  if (supported && file.size <= SKIP_BELOW_BYTES) return file;

  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;
    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const scale = MAX_DIMENSION / Math.max(width, height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // JPEG has no transparency: put cut-outs on white instead of black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    let blob: Blob | null = null;
    for (const quality of QUALITIES) {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= TARGET_MAX_BYTES) break;
    }
    if (!blob) return file;
    // Already-small supported files: keep whichever is smaller.
    if (supported && blob.size >= file.size) return file;

    const newName = (file.name.replace(/\.\w+$/, "") || "photo") + ".jpg";
    return new File([blob], newName, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export async function compressImages(files: File[]): Promise<File[]> {
  return Promise.all(files.map(compressImage));
}
