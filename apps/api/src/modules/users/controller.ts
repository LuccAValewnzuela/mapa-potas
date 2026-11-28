import type { Context } from "hono";
import { currentUser, type AuthEnv } from "../../middleware/auth";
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
