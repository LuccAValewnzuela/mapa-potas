import { z } from "zod";
import {
  IMAGE_UPLOAD_EXTENSIONS,
  IMAGE_UPLOAD_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
} from "../../../lib/image-upload";

export const PHOTO_UPLOAD_MIME_TYPES = IMAGE_UPLOAD_MIME_TYPES;

export type PhotoUploadMimeType = (typeof PHOTO_UPLOAD_MIME_TYPES)[number];

export const MAX_PHOTO_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_BYTES;

export const PHOTO_UPLOAD_EXTENSIONS: Record<PhotoUploadMimeType, string> = IMAGE_UPLOAD_EXTENSIONS;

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
