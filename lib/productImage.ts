import type { SupabaseClient } from "@supabase/supabase-js";

export const PRODUCT_IMAGE_BUCKET = "product-images";
export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMAGE_LONG_SIDE = 800;
export const TARGET_IMAGE_BYTES = 150 * 1024; // 150 KB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

export type ImageFileLike = {
  name: string;
  type: string;
  size: number;
};

export type CompressedImage = {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg";
  ext: "webp" | "jpg";
};

export function productImageAlt(
  name: string,
  brand?: string | null,
  potency?: string | null,
): string {
  return [name, brand, potency].filter(Boolean).join(" · ") || "Medicine";
}

export function validateImageFile(file: ImageFileLike): string | null {
  const mime = file.type.trim().toLowerCase();
  const ext = file.name.split(".").pop()?.trim().toLowerCase() ?? "";
  const typeOk = mime
    ? ALLOWED_MIME_TYPES.has(mime)
    : ALLOWED_EXTENSIONS.has(ext);
  if (!typeOk) {
    return "Only JPG, PNG, and WebP images are allowed.";
  }
  if (file.size <= 0) {
    return "This image file is empty.";
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    return "Image must be 10 MB or smaller.";
  }
  return null;
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mime: "image/webp" | "image/jpeg",
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

export async function compressProductImage(
  file: File,
): Promise<CompressedImage> {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);

  const bitmap = await createImageBitmap(file);
  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    const baseScale = Math.min(1, MAX_IMAGE_LONG_SIDE / longest);

    const attempts: { scaleFactor: number; quality: number }[] = [
      { scaleFactor: 1, quality: 0.82 },
      { scaleFactor: 1, quality: 0.72 },
      { scaleFactor: 1, quality: 0.6 },
      { scaleFactor: 1, quality: 0.48 },
      { scaleFactor: 0.75, quality: 0.6 },
      { scaleFactor: 0.6, quality: 0.5 },
    ];

    let best: CompressedImage | null = null;

    for (const attempt of attempts) {
      const scale = baseScale * attempt.scaleFactor;
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("This browser cannot process images.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(bitmap, 0, 0, w, h);

      let blob = await encodeCanvas(canvas, "image/webp", attempt.quality);
      let contentType: "image/webp" | "image/jpeg" = "image/webp";
      let ext: "webp" | "jpg" = "webp";

      if (!blob || blob.type !== "image/webp") {
        blob = await encodeCanvas(canvas, "image/jpeg", attempt.quality);
        contentType = "image/jpeg";
        ext = "jpg";
      }

      if (!blob) throw new Error("Could not compress the image.");
      best = { blob, contentType, ext };
      if (blob.size <= TARGET_IMAGE_BYTES) return best;
    }

    if (!best) throw new Error("Could not compress the image.");
    return best;
  } finally {
    bitmap.close();
  }
}

const SUPABASE_HOST = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : null;
  } catch {
    return null;
  }
})();

const BUCKET_PREFIX = `/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`;

export function isSupabaseProductImageUrl(src: string): boolean {
  try {
    const u = new URL(src);
    if (u.protocol !== "https:") return false;
    if (SUPABASE_HOST && u.hostname !== SUPABASE_HOST) return false;
    return u.pathname.startsWith(BUCKET_PREFIX);
  } catch {
    return false;
  }
}

function thumbnailStoragePath(originalPath: string): string {
  const slashIndex = originalPath.lastIndexOf("/");
  const extensionIndex = originalPath.lastIndexOf(".");
  const pathWithoutExtension =
    extensionIndex > slashIndex
      ? originalPath.slice(0, extensionIndex)
      : originalPath;
  return `thumbs/${pathWithoutExtension}.webp`;
}

export function getThumbUrl(
  imageUrl: string | null | undefined,
): string | null {
  if (!imageUrl || !isSupabaseProductImageUrl(imageUrl)) return imageUrl ?? null;

  const url = new URL(imageUrl);
  const originalPath = url.pathname.slice(BUCKET_PREFIX.length);
  if (originalPath.startsWith("thumbs/")) return imageUrl;

  const slashIndex = originalPath.lastIndexOf("/");
  const extensionIndex = originalPath.lastIndexOf(".");
  if (extensionIndex <= slashIndex) return imageUrl;

  url.pathname = `${BUCKET_PREFIX}${thumbnailStoragePath(originalPath)}`;
  return url.toString();
}

export function extractStoragePath(imageUrl: string | null | undefined): string | null {
  if (!imageUrl) return null;
  try {
    const u = new URL(imageUrl);
    if (SUPABASE_HOST && u.hostname !== SUPABASE_HOST) return null;
    if (!u.pathname.startsWith(BUCKET_PREFIX)) return null;
    const rel = decodeURIComponent(u.pathname.slice(BUCKET_PREFIX.length));
    return rel || null;
  } catch {
    return null;
  }
}

export function toProductImageSlug(
  name: string | number | null | undefined,
): string {
  const raw = String(name ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase();
  const slug = raw
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "medicine";
}

async function createProductThumbnail(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  try {
    const width = Math.min(240, bitmap.width);
    const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot process images.");

    context.drawImage(bitmap, 0, 0, width, height);
    const thumbnail = await encodeCanvas(canvas, "image/webp", 0.72);
    if (!thumbnail || thumbnail.type !== "image/webp") {
      throw new Error("Could not create a WebP thumbnail.");
    }
    return thumbnail;
  } finally {
    bitmap.close();
  }
}

export async function uploadProductImage(
  client: SupabaseClient,
  productNameOrId: string | number | null | undefined,
  compressed: CompressedImage,
): Promise<{ path: string; publicUrl: string }> {
  const nameSlug = toProductImageSlug(productNameOrId);
  const unique = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const path = `products/${nameSlug}-${unique}.${compressed.ext}`;
  const thumbnail = await createProductThumbnail(compressed.blob);
  const thumbnailPath = thumbnailStoragePath(path);

  const { error } = await client.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(path, compressed.blob, {
      contentType: compressed.contentType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) throw new Error(error.message);

  const { error: thumbnailError } = await client.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(thumbnailPath, thumbnail, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });

  if (thumbnailError) {
    const { error: cleanupError } = await client.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .remove([path, thumbnailPath]);
    const cleanupMessage = cleanupError
      ? ` Original cleanup failed: ${cleanupError.message}`
      : "";
    throw new Error(
      `Thumbnail upload failed: ${thumbnailError.message}.${cleanupMessage}`,
    );
  }

  const { data } = client.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .getPublicUrl(path);

  return { path, publicUrl: data.publicUrl };
}

export async function deleteProductImageByUrl(
  client: SupabaseClient,
  imageUrl: string | null | undefined,
): Promise<void> {
  const path = extractStoragePath(imageUrl);
  if (!path) return;
  await client.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .remove([path, thumbnailStoragePath(path)]);
}

export async function deleteProductImageByPath(
  client: SupabaseClient,
  path: string | null | undefined,
): Promise<void> {
  if (!path) return;
  await client.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .remove([path, thumbnailStoragePath(path)]);
}
