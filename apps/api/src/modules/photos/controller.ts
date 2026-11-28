import type { Context } from "hono";
import { AppError } from "../../lib/errors";
import { usesObjectStorage } from "../../lib/storage";
import { currentUser, type AuthEnv } from "../../middleware/auth";
import { eventIdSchema } from "../events/dto/event-id.dto";
import { toPhotoDto } from "./dto/photo.dto";
import {
  completePhotoUploadSchema,
  createPhotoUploadUrlSchema,
} from "./dto/photo-upload.dto";
import { photoIdSchema } from "./dto/photo-id.dto";
import { PhotosService } from "./service";

export class PhotosController {
  static async upload(c: Context<AuthEnv>) {
    const eventId = eventIdSchema.parse(c.req.param("id"));
    const body = await c.req.parseBody();
    const file = body.photo;
    if (!(file instanceof File)) {
      throw new AppError(400, "invalid_photo", "Multipart field 'photo' is required");
    }

    const photo = await PhotosService.upload(eventId, currentUser(c), file);
    return c.json(toPhotoDto(photo), 201);
  }

  static async createUploadUrl(c: Context<AuthEnv>) {
    const eventId = eventIdSchema.parse(c.req.param("id"));
    const input = createPhotoUploadUrlSchema.parse(await c.req.json());
    const upload = await PhotosService.createUploadUrl(eventId, currentUser(c), input);

    return c.json(upload);
  }

  static async completeUpload(c: Context<AuthEnv>) {
    const eventId = eventIdSchema.parse(c.req.param("id"));
    const input = completePhotoUploadSchema.parse(await c.req.json());
    const photo = await PhotosService.completeUpload(eventId, currentUser(c), input);

    return c.json(toPhotoDto(photo), 201);
  }

  static async getBytes(c: Context<AuthEnv>) {
    const id = photoIdSchema.parse(c.req.param("id"));

    if (usesObjectStorage()) {
      const { url } = await PhotosService.getReadUrl(id, c.get("user"));
      c.header("Cache-Control", "no-store");
      return c.redirect(url, 302);
    }

    const { photo, bytes } = await PhotosService.getBytes(id, c.get("user"));

    return c.body(bytes, 200, {
      "Content-Type": photo.mimeType,
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
  }

  static async delete(c: Context<AuthEnv>) {
    const id = photoIdSchema.parse(c.req.param("id"));
    await PhotosService.delete(id, currentUser(c));

    return c.body(null, 204);
  }
}
