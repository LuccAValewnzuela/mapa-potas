import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { currentUser, type AuthEnv } from "../../middleware/auth";
import type { AuthUserDto } from "./dto/auth-user.dto";
import { linkSchema } from "./dto/link.dto";
import { loginSchema } from "./dto/login.dto";
import { registerSchema } from "./dto/register.dto";
import type { Session } from "./models/session";
import { AuthService } from "./service";

export class AuthController {
  static async register(c: Context<AuthEnv>) {
    const dto = registerSchema.parse(await c.req.json());
    const result = await AuthService.register({
      username: dto.username,
      password: dto.password,
    });
    AuthController.setSessionCookie(c, result.session);
    return c.json(AuthController.toDto(result.user), 201);
  }

  static async linkableUsers(c: Context<AuthEnv>) {
    return c.json(await AuthService.linkableUsers(currentUser(c).id));
  }

  static async link(c: Context<AuthEnv>) {
    const dto = linkSchema.parse(await c.req.json());
    const result = await AuthService.link({
      userId: currentUser(c).id,
      placeholderUserId: dto.placeholderUserId,
    });
    AuthController.setSessionCookie(c, result.session);
    return c.json(AuthController.toDto(result.user));
  }

  static async login(c: Context<AuthEnv>) {
    const dto = loginSchema.parse(await c.req.json());
    const result = await AuthService.login({
      username: dto.username,
      password: dto.password,
    });
    AuthController.setSessionCookie(c, result.session);
    return c.json(AuthController.toDto(result.user));
  }

  static async me(c: Context<AuthEnv>) {
    return c.json(AuthController.toDto(currentUser(c)));
  }

  static async logout(c: Context<AuthEnv>) {
    const sessionId = getCookie(c, "session");
    if (sessionId && z.uuid().safeParse(sessionId).success) {
      await AuthService.logout(sessionId);
    }

    deleteCookie(c, "session", { path: "/" });
    return c.body(null, 204);
  }

  private static toDto(user: {
    id: string;
    username: string;
    displayName: string;
    avatarKey: string | null;
    status: AuthUserDto["status"];
    role: AuthUserDto["role"];
    createdAt: Date;
    needsLink: boolean;
  }): AuthUserDto {
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarKey: user.avatarKey,
      status: user.status,
      role: user.role,
      createdAt: user.createdAt,
      needsLink: user.needsLink,
    };
  }

  private static setSessionCookie(c: Context, session: Session) {
    setCookie(c, "session", session.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Lax",
      path: "/",
      expires: session.expiresAt,
    });
  }
}
