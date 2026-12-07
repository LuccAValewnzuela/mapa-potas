import type { Context, MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import { z } from "zod";
import { AppError } from "../lib/errors";
import type { SessionUser } from "../modules/auth/models/session-user";
import { AuthRepository } from "../modules/auth/repository";

export type AuthEnv = {
  Variables: {
    user?: SessionUser;
  };
};

async function findSessionUser(c: Context): Promise<SessionUser | null> {
  const sessionId = getCookie(c, "session");
  if (!sessionId || !z.uuid().safeParse(sessionId).success) {
    return null;
  }

  const row = await AuthRepository.findSessionUser(sessionId);
  if (!row || row.expiresAt <= new Date()) {
    return null;
  }

  return {
      id: row.id,
      username: row.username,
      displayName: row.displayName,
      avatarKey: row.avatarKey,
      status: row.status,
    role: row.role,
    createdAt: row.createdAt,
    needsLink: row.status === "pending",
  };
}

async function sessionUser(c: Context): Promise<SessionUser> {
  const user = await findSessionUser(c);
  if (!user) {
    throw new AppError(401, "unauthorized", "Login required");
  }
  return user;
}

export function currentUser(c: Context<AuthEnv>): SessionUser {
  const user = c.get("user");
  if (!user) {
    throw new AppError(401, "unauthorized", "Login required");
  }
  return user;
}

export const optionalUser: MiddlewareHandler<AuthEnv> = async (c, next) => {
  c.set("user", (await findSessionUser(c)) ?? undefined);
  await next();
};

export const requireUser: MiddlewareHandler<AuthEnv> = async (c, next) => {
  c.set("user", await sessionUser(c));
  await next();
};

export const requireAdmin: MiddlewareHandler<AuthEnv> = async (c, next) => {
  const user = await sessionUser(c);
  if (user.role !== "admin" || user.status !== "active") {
    throw new AppError(403, "forbidden", "Admin only");
  }
  c.set("user", user);
  await next();
};

export const requireActiveUser: MiddlewareHandler<AuthEnv> = async (c, next) => {
  const user = await sessionUser(c);
  if (user.status !== "active") {
    throw new AppError(403, "forbidden", "Active users only");
  }
  c.set("user", user);
  await next();
};
