export const IMAGE_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type ImageUploadMimeType = (typeof IMAGE_UPLOAD_MIME_TYPES)[number];

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;

export const IMAGE_UPLOAD_EXTENSIONS: Record<ImageUploadMimeType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const CONTENT_TYPES_BY_EXTENSION: Record<string, ImageUploadMimeType> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export function imageExtensionFor(contentType: string) {
  return (IMAGE_UPLOAD_EXTENSIONS as Record<string, string | undefined>)[contentType];
}

export function imageContentTypeFor(storageKey: string) {
  const extension = storageKey.slice(storageKey.lastIndexOf(".")).toLowerCase();
  return CONTENT_TYPES_BY_EXTENSION[extension] ?? null;
}
