import type { Context } from "hono";
import { AppError } from "../../lib/errors";
import { imageContentTypeFor } from "../../lib/image-upload";
import {
  getSignedReadUrl,
  readFile,
  statFile,
  usesObjectStorage,
} from "../../lib/storage";
import { currentUser, type AuthEnv } from "../../middleware/auth";
import {
  completeAvatarUploadSchema,
  createAvatarUploadUrlSchema,
} from "./dto/avatar-upload.dto";
import { createUserSchema } from "./dto/create-user.dto";
import { userIdSchema } from "./dto/user-id.dto";
import { userQuerySchema } from "./dto/user-query.dto";
import type { UserDto } from "./dto/user.dto";
import type { User } from "./models/user";
import { UsersService } from "./service";

export class UsersController {
  static async create(c: Context<AuthEnv>) {
    const dto = createUserSchema.parse(await c.req.json());
    const user = await UsersService.createPlaceholder({
      username: dto.username,
      createdBy: currentUser(c).id,
    });
    return c.json(UsersController.toDto(user), 201);
  }

  static async getUsers(c: Context) {
    const users = await UsersService.getUsers({ status: "active" });
    return c.json(users.map(UsersController.toDto));
  }

  static async getByUsername(c: Context) {
    const user = await UsersService.getByUsername(c.req.param("username") ?? "");
    return c.json(UsersController.toDto(user));
  }

  static async getAvatar(c: Context<AuthEnv>) {
    const { storageKey } = await UsersService.getAvatar(
      c.req.param("username") ?? "",
      c.get("user"),
    );

    if (usesObjectStorage()) {
      try {
        await statFile(storageKey);
        const url = await getSignedReadUrl(storageKey);
        c.header("Cache-Control", "no-store");
        return c.redirect(url, 302);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          throw new AppError(404, "avatar_not_found", "Avatar not found");
        }
        throw error;
      }
    }

    try {
      const bytes = await readFile(storageKey);
      return c.body(bytes, 200, {
        "Content-Type": imageContentTypeFor(storageKey) ?? "application/octet-stream",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new AppError(404, "avatar_not_found", "Avatar not found");
      }
      throw error;
    }
  }

  static async uploadAvatar(c: Context<AuthEnv>) {
    const body = await c.req.parseBody();
    const file = body.photo;
    if (!(file instanceof File)) {
      throw new AppError(400, "invalid_avatar", "Multipart field 'photo' is required");
    }

    const user = await UsersService.uploadAvatar(currentUser(c).id, file);
    return c.json(UsersController.toDto(user), 201);
  }

  static async createAvatarUploadUrl(c: Context<AuthEnv>) {
    const input = createAvatarUploadUrlSchema.parse(await c.req.json());
    const upload = await UsersService.createAvatarUploadUrl(currentUser(c).id, input);

    return c.json(upload);
  }

  static async completeAvatarUpload(c: Context<AuthEnv>) {
    const input = completeAvatarUploadSchema.parse(await c.req.json());
    const user = await UsersService.completeAvatarUpload(currentUser(c).id, input);

    return c.json(UsersController.toDto(user), 201);
  }

  static async removeAvatar(c: Context<AuthEnv>) {
    await UsersService.removeAvatar(currentUser(c).id);

    return c.body(null, 204);
  }

  static async getAdminUsers(c: Context) {
    const dto = userQuerySchema.parse(c.req.query());
    const users = await UsersService.getUsers({
      status: dto.status,
      role: dto.role,
    });
    return c.json(users.map(UsersController.toDto));
  }

  static async approve(c: Context<AuthEnv>) {
    const user = await UsersService.approve(userIdSchema.parse(c.req.param("id")), currentUser(c).id);
    return c.json(UsersController.toDto(user));
  }

  static async reject(c: Context<AuthEnv>) {
    const user = await UsersService.reject(userIdSchema.parse(c.req.param("id")), currentUser(c).id);
    return c.json(UsersController.toDto(user));
  }

  private static toDto(user: User): UserDto {
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarKey: user.avatarKey,
      isPlaceholder: user.isPlaceholder,
      status: user.status,
      role: user.role,
      createdAt: user.createdAt,
      claimedAt: user.claimedAt,
      reviewedAt: user.reviewedAt,
      reviewedBy: user.reviewedBy,
      createdBy: user.createdBy,
    };
  }
}
