import { randomUUID } from "node:crypto";
import { z } from "zod";
import { isActiveAdmin } from "../../lib/authorization";
import { AppError, isUniqueViolation } from "../../lib/errors";
import { imageExtensionFor, MAX_IMAGE_UPLOAD_BYTES } from "../../lib/image-upload";
import {
  deleteFile,
  getSignedUploadUrl,
  saveFile,
  statFile,
  usesObjectStorage,
} from "../../lib/storage";
import type { SessionUser } from "../auth/models/session-user";
import type {
  AvatarUploadUrlDto,
  CompleteAvatarUploadDto,
  CreateAvatarUploadUrlDto,
} from "./dto/avatar-upload.dto";
import type { User } from "./models/user";
import type { UserQuery } from "./models/user-query";
import { UsersRepository } from "./repository";

export class UsersService {
  static async getUsers(query: UserQuery = {}): Promise<User[]> {
    return UsersRepository.getUsers(query);
  }

  static async getByUsername(username: string): Promise<User> {
    const [user] = await UsersRepository.getUsers({
      username: username.toLowerCase(),
      status: "active",
    });
    if (!user) throw new AppError(404, "user_not_found", "User not found");
    return user;
  }

  static async createPlaceholder(input: { username: string; createdBy: string }) {
    try {
      return await UsersRepository.insertPlaceholder(input);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AppError(409, "username_taken", "Username already taken");
      }
      throw error;
    }
  }

  static async uploadAvatar(userId: string, file: File) {
    const extension = UsersService.validateAvatarUpload(file.type, file.size);
    const storageKey = `avatars/${userId}/${randomUUID()}${extension}`;
    await saveFile(storageKey, new Uint8Array(await file.arrayBuffer()));

    try {
      return await UsersService.setAvatar(userId, storageKey);
    } catch (error) {
      await deleteFile(storageKey).catch((cleanupError) => {
        console.error("Failed to clean up uploaded avatar file", cleanupError);
      });
      throw error;
    }
  }

  static async createAvatarUploadUrl(
    userId: string,
    input: CreateAvatarUploadUrlDto,
  ): Promise<AvatarUploadUrlDto> {
    const extension = UsersService.validateAvatarUpload(input.contentType, input.size);
    if (!usesObjectStorage()) return { mode: "local" };

    const storageKey = `avatars/${userId}/${randomUUID()}${extension}`;
    const uploadUrl = await getSignedUploadUrl(storageKey, input.contentType);

    return {
      mode: "direct",
      uploadUrl,
      storageKey,
      headers: { "Content-Type": input.contentType },
    };
  }

  static async completeAvatarUpload(userId: string, input: CompleteAvatarUploadDto) {
    UsersService.assertAvatarUploadKey(input.storageKey, userId, input.contentType);

    let stat;
    try {
      stat = await statFile(input.storageKey);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new AppError(400, "invalid_avatar", "Uploaded avatar was not found");
      }
      throw error;
    }

    if (stat.size === 0) {
      throw new AppError(400, "invalid_avatar", "Avatar is empty");
    }
    if (stat.size > MAX_IMAGE_UPLOAD_BYTES) {
      throw new AppError(413, "payload_too_large", "Avatar must be 10 MB or smaller");
    }
    if (stat.contentType && stat.contentType !== input.contentType) {
      throw new AppError(415, "unsupported_media_type", "Uploaded avatar type does not match");
    }

    return UsersService.setAvatar(userId, input.storageKey);
  }

  static async getAvatar(username: string, actor?: SessionUser | null) {
    const [user] = await UsersRepository.getUsers({ username: username.toLowerCase() });
    if (!user) throw new AppError(404, "user_not_found", "User not found");

    if (user.status !== "active" && user.id !== actor?.id && !isActiveAdmin(actor)) {
      throw new AppError(404, "user_not_found", "User not found");
    }
    if (!user.avatarKey) throw new AppError(404, "avatar_not_found", "Avatar not found");

    return { user, storageKey: user.avatarKey };
  }

  static async setAvatar(userId: string, storageKey: string) {
    const [current] = await UsersRepository.getUsers({ id: userId });
    if (!current) throw new AppError(404, "user_not_found", "User not found");

    let updated;
    try {
      updated = await UsersRepository.updateAvatar(userId, storageKey);
    } catch (error) {
      await deleteFile(storageKey).catch((cleanupError) => {
        console.error("Failed to clean up uploaded avatar file", cleanupError);
      });
      throw error;
    }
    if (!updated) throw new AppError(404, "user_not_found", "User not found");

    if (current.avatarKey && current.avatarKey !== storageKey) {
      await deleteFile(current.avatarKey).catch((error) => {
        console.error("Failed to delete previous avatar file", error);
      });
    }

    return updated;
  }

  static async removeAvatar(userId: string) {
    const [current] = await UsersRepository.getUsers({ id: userId });
    if (!current) throw new AppError(404, "user_not_found", "User not found");

    const updated = await UsersRepository.updateAvatar(userId, null);
    if (!updated) throw new AppError(404, "user_not_found", "User not found");

    if (current.avatarKey) {
      await deleteFile(current.avatarKey).catch((error) => {
        console.error("Failed to delete avatar file", error);
      });
    }

    return updated;
  }

  static async approve(id: string, reviewerId: string) {
    return UsersService.review(id, "active", reviewerId);
  }

  static async reject(id: string, reviewerId: string) {
    return UsersService.review(id, "rejected", reviewerId);
  }

  private static validateAvatarUpload(contentType: string, size: number) {
    const extension = imageExtensionFor(contentType);
    if (!extension) {
      throw new AppError(415, "unsupported_media_type", "Unsupported image type");
    }
    if (size === 0) {
      throw new AppError(400, "invalid_avatar", "Avatar is empty");
    }
    if (size > MAX_IMAGE_UPLOAD_BYTES) {
      throw new AppError(413, "payload_too_large", "Avatar must be 10 MB or smaller");
    }

    return extension;
  }

  private static assertAvatarUploadKey(
    storageKey: string,
    userId: string,
    contentType: string,
  ) {
    const extension = imageExtensionFor(contentType);
    const prefix = `avatars/${userId}/`;
    if (!extension || !storageKey.startsWith(prefix) || !storageKey.endsWith(extension)) {
      throw new AppError(400, "invalid_avatar", "Invalid storage key");
    }

    const uuid = storageKey.slice(prefix.length, storageKey.length - extension.length);
    if (!z.uuid().safeParse(uuid).success) {
      throw new AppError(400, "invalid_avatar", "Invalid storage key");
    }
  }

  private static async review(id: string, status: "active" | "rejected", reviewerId: string): Promise<User> {
    const user = await UsersRepository.reviewUser(id, status, reviewerId);
    if (!user) throw new AppError(404, "user_not_found", "User not found");
    return user;
  }
}
