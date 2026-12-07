import { z } from "zod";
import { IMAGE_UPLOAD_MIME_TYPES } from "../../../lib/image-upload";

export const createAvatarUploadUrlSchema = z.object({
  contentType: z.enum(IMAGE_UPLOAD_MIME_TYPES),
  size: z.number().int().positive(),
});

export type CreateAvatarUploadUrlDto = z.infer<typeof createAvatarUploadUrlSchema>;

export const completeAvatarUploadSchema = z.object({
  storageKey: z
    .string()
    .min(1)
    .max(500)
    .regex(/^avatars\/[0-9a-fA-F-]+\/[0-9a-fA-F-]+\.(jpg|png|webp|gif)$/),
  contentType: z.enum(IMAGE_UPLOAD_MIME_TYPES),
});

export type CompleteAvatarUploadDto = z.infer<typeof completeAvatarUploadSchema>;

export type AvatarUploadUrlDto =
  | { mode: "local" }
  | {
      mode: "direct";
      uploadUrl: string;
      storageKey: string;
      headers: Record<string, string>;
    };
