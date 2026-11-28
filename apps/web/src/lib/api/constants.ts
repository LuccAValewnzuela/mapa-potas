export const PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type PhotoMimeType = (typeof PHOTO_MIME_TYPES)[number];

export const MAX_PHOTO_UPLOAD_BYTES = 10 * 1024 * 1024;

export const PHOTO_ACCEPT_ATTRIBUTE = PHOTO_MIME_TYPES.join(",");

export function isSupportedPhotoType(type: string): type is PhotoMimeType {
  return PHOTO_MIME_TYPES.some((mimeType) => mimeType === type);
}
