import { randomUUID } from "node:crypto";
import { z } from "zod";
import { assertCanDeletePhoto, assertCanUploadPhoto, isActiveAdmin } from "../../lib/authorization";
import { AppError } from "../../lib/errors";
import {
  deleteFile,
  getSignedReadUrl,
  getSignedUploadUrl,
  readFile,
  saveFile,
  statFile,
  usesObjectStorage,
} from "../../lib/storage";
import type { SessionUser } from "../auth/models/session-user";
import { EventsService } from "../events/service";
import {
  MAX_PHOTO_UPLOAD_BYTES,
  PHOTO_UPLOAD_EXTENSIONS,
  type CompletePhotoUploadDto,
  type CreatePhotoUploadUrlDto,
  type PhotoUploadUrlDto,
} from "./dto/photo-upload.dto";
import { PhotosRepository } from "./repository";

export class PhotosService {
  static async upload(eventId: string, actor: SessionUser, file: File) {
    const event = await EventsService.getEventForActor(eventId, actor);
    assertCanUploadPhoto(actor, event);

    const extension = this.validateUpload(file.type, file.size);
    const storageKey = `photos/${randomUUID()}${extension}`;
    await saveFile(storageKey, new Uint8Array(await file.arrayBuffer()));

    return this.createPhotoRecord({
      eventId,
      uploadedBy: actor.id,
      storageKey,
      mimeType: file.type,
    });
  }

  static async createUploadUrl(
    eventId: string,
    actor: SessionUser,
    input: CreatePhotoUploadUrlDto,
  ): Promise<PhotoUploadUrlDto> {
    const event = await EventsService.getEventForActor(eventId, actor);
    assertCanUploadPhoto(actor, event);

    const extension = this.validateUpload(input.contentType, input.size);
    if (!usesObjectStorage()) return { mode: "local" };

    const storageKey = `photos/${eventId}/${actor.id}/${randomUUID()}${extension}`;
    const uploadUrl = await getSignedUploadUrl(storageKey, input.contentType);

    return {
      mode: "direct",
      uploadUrl,
      storageKey,
      headers: { "Content-Type": input.contentType },
    };
  }

  static async completeUpload(
    eventId: string,
    actor: SessionUser,
    input: CompletePhotoUploadDto,
  ) {
    const event = await EventsService.getEventForActor(eventId, actor);
    assertCanUploadPhoto(actor, event);
    this.assertUploadKey(input.storageKey, eventId, actor.id, input.contentType);

    let stat;
    try {
      stat = await statFile(input.storageKey);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new AppError(400, "invalid_photo", "Uploaded photo was not found");
      }
      throw error;
    }

    if (stat.size === 0) {
      throw new AppError(400, "invalid_photo", "Photo is empty");
    }
    if (stat.size > MAX_PHOTO_UPLOAD_BYTES) {
      throw new AppError(413, "payload_too_large", "Photo must be 10 MB or smaller");
    }
    if (stat.contentType && stat.contentType !== input.contentType) {
      throw new AppError(415, "unsupported_media_type", "Uploaded photo type does not match");
    }

    return this.createPhotoRecord({
      eventId,
      uploadedBy: actor.id,
      storageKey: input.storageKey,
      mimeType: input.contentType,
    });
  }

  static async getBytes(id: string, actor?: SessionUser | null) {
    const photo = await PhotosRepository.getPhotoById(id, {
      includeInactive: isActiveAdmin(actor),
    });
    if (!photo) throw new AppError(404, "photo_not_found", "Photo not found");

    try {
      const bytes = await readFile(photo.storageKey);
      return { photo, bytes };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new AppError(404, "photo_not_found", "Photo not found");
      }
      throw error;
    }
  }

  static async getReadUrl(id: string, actor?: SessionUser | null) {
    const photo = await PhotosRepository.getPhotoById(id, {
      includeInactive: isActiveAdmin(actor),
    });
    if (!photo) throw new AppError(404, "photo_not_found", "Photo not found");

    try {
      await statFile(photo.storageKey);
      const url = await getSignedReadUrl(photo.storageKey);
      return { photo, url };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new AppError(404, "photo_not_found", "Photo not found");
      }
      throw error;
    }
  }

  static async delete(id: string, actor: SessionUser) {
    const photo = await PhotosRepository.getPhotoById(id, {
      includeInactive: isActiveAdmin(actor),
    });
    if (!photo) throw new AppError(404, "photo_not_found", "Photo not found");
    assertCanDeletePhoto(actor, photo);

    const deleted = await PhotosRepository.deletePhoto(id);
    if (!deleted) throw new AppError(404, "photo_not_found", "Photo not found");

    await deleteFile(deleted.storageKey).catch((error) => {
      console.error("Failed to delete photo file", error);
    });
  }

  private static validateUpload(contentType: string, size: number) {
    const extension = this.extensionFor(contentType);
    if (!extension) {
      throw new AppError(415, "unsupported_media_type", "Unsupported image type");
    }
    if (size === 0) {
      throw new AppError(400, "invalid_photo", "Photo is empty");
    }
    if (size > MAX_PHOTO_UPLOAD_BYTES) {
      throw new AppError(413, "payload_too_large", "Photo must be 10 MB or smaller");
    }

    return extension;
  }

  private static extensionFor(contentType: string) {
    return (PHOTO_UPLOAD_EXTENSIONS as Record<string, string | undefined>)[contentType];
  }

  private static assertUploadKey(
    storageKey: string,
    eventId: string,
    userId: string,
    contentType: string,
  ) {
    const extension = this.extensionFor(contentType);
    const prefix = `photos/${eventId}/${userId}/`;
    if (!extension || !storageKey.startsWith(prefix) || !storageKey.endsWith(extension)) {
      throw new AppError(400, "invalid_photo", "Invalid storage key");
    }

    const uuid = storageKey.slice(prefix.length, storageKey.length - extension.length);
    if (!z.uuid().safeParse(uuid).success) {
      throw new AppError(400, "invalid_photo", "Invalid storage key");
    }
  }

  private static async createPhotoRecord(input: {
    eventId: string;
    uploadedBy: string;
    storageKey: string;
    mimeType: string;
  }) {
    try {
      const photo = await PhotosRepository.createPhoto(input);
      if (!photo) throw new Error("Photo insert failed");
      return photo;
    } catch (error) {
      await deleteFile(input.storageKey).catch((cleanupError) => {
        console.error("Failed to clean up uploaded photo file", cleanupError);
      });
      throw error;
    }
  }
}
