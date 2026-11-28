import { z } from "zod";

export const PHOTO_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type PhotoUploadMimeType = (typeof PHOTO_UPLOAD_MIME_TYPES)[number];

export const MAX_PHOTO_UPLOAD_BYTES = 10 * 1024 * 1024;

export const PHOTO_UPLOAD_EXTENSIONS: Record<PhotoUploadMimeType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export const createPhotoUploadUrlSchema = z.object({
  contentType: z.enum(PHOTO_UPLOAD_MIME_TYPES),
  size: z.number().int().positive(),
});

export type CreatePhotoUploadUrlDto = z.infer<typeof createPhotoUploadUrlSchema>;

export const completePhotoUploadSchema = z.object({
  storageKey: z
    .string()
    .min(1)
    .max(500)
    .regex(/^photos\/[0-9a-fA-F-]+\/[0-9a-fA-F-]+\/[0-9a-fA-F-]+\.(jpg|png|webp|gif)$/),
  contentType: z.enum(PHOTO_UPLOAD_MIME_TYPES),
});

export type CompletePhotoUploadDto = z.infer<typeof completePhotoUploadSchema>;

export type PhotoUploadUrlDto =
  | { mode: "local" }
  | {
      mode: "direct";
      uploadUrl: string;
      storageKey: string;
      headers: Record<string, string>;
    };
