/** Optimize only sources explicitly allowed in next.config; preserve arbitrary admin URLs. */
export function canOptimizeImage(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:") return false;
    if (url.hostname === "www.getsmarter-group.com") return /^\/image\/[^/]+\.(jpe?g|png|webp|avif)$/i.test(url.pathname);
    if (url.hostname === "res.cloudinary.com") return /^\/[^/]+\/image\/upload\/.*\.(jpe?g|png|webp|avif)$/i.test(url.pathname);
    return false;
  } catch { return false; }
}

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const UPLOADED_IMAGE_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export const UPLOADED_IMAGE_PREFIX = "/api/media/";

export function isUploadedImagePath(value: string): boolean {
  return value.startsWith(UPLOADED_IMAGE_PREFIX) &&
    UPLOADED_IMAGE_ID.test(value.slice(UPLOADED_IMAGE_PREFIX.length));
}
