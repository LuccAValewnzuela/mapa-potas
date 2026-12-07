import { randomBytes } from "node:crypto";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../db";
import { sessions, users } from "../../db/schema";
import { isUniqueViolation } from "../../lib/errors";
import type { LinkableUserDto } from "./dto/linkable-user.dto";

export class UsernameTakenError extends Error {}

export class LinkNotAllowedError extends Error {}

export class PlaceholderUnavailableError extends Error {}

export class AuthRepository {
  static async findUserByUsername(username: string) {
    return await db.select().from(users).where(eq(users.username, username)).limit(1).then((rows) => rows[0]);
  }

  static async findUserById(id: string) {
    return await db.select().from(users).where(eq(users.id, id)).limit(1).then((rows) => rows[0]);
  }

  static async insertRegistration(input: { displayName: string; passwordHash: string }) {
    try {
      const [user] = await db
        .insert(users)
        .values({
          username: `tmp_${randomBytes(6).toString("hex")}`,
          displayName: input.displayName,
          passwordHash: input.passwordHash,
        })
        .returning();
      return user;
    } catch (error) {
      if (isUniqueViolation(error)) throw new UsernameTakenError();
      throw error;
    }
  }

  static async findLinkableUsers(): Promise<LinkableUserDto[]> {
    return await db
      .select({
        id: users.id,
        username: users.username,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(
        and(
          eq(users.isPlaceholder, true),
          eq(users.status, "pending"),
          isNull(users.claimedAt),
          isNull(users.passwordHash),
        ),
      )
      .orderBy(asc(users.username));
  }

  static async claimRegistration(input: {
    registrationId: string;
    placeholderId: string;
    expiresAt: Date;
  }) {
    return await db.transaction(async (tx) => {
      const [registration] = await tx
        .select()
        .from(users)
        .where(eq(users.id, input.registrationId))
        .limit(1);
      if (
        !registration ||
        registration.status !== "pending" ||
        registration.isPlaceholder ||
        !registration.passwordHash
      ) {
        throw new LinkNotAllowedError();
      }

      const [placeholder] = await tx
        .select()
        .from(users)
        .where(
          and(
            eq(users.id, input.placeholderId),
            eq(users.isPlaceholder, true),
            eq(users.status, "pending"),
            isNull(users.claimedAt),
            isNull(users.passwordHash),
          ),
        )
        .limit(1)
        .for("update");
      if (!placeholder) throw new PlaceholderUnavailableError();

      const now = new Date();
      const [claimed] = await tx
        .update(users)
        .set({
          displayName: registration.displayName,
          passwordHash: registration.passwordHash,
          status: "active",
          claimedAt: now,
          reviewedAt: now,
          reviewedBy: placeholder.createdBy,
        })
        .where(and(eq(users.id, placeholder.id), isNull(users.claimedAt)))
        .returning();
      if (!claimed) throw new PlaceholderUnavailableError();

      await tx.delete(users).where(eq(users.id, registration.id));
      const [session] = await tx
        .insert(sessions)
        .values({ userId: claimed.id, expiresAt: input.expiresAt })
        .returning();
      return { user: claimed, session };
    });
  }

  static async insertSession(userId: string, expiresAt: Date) {
    const [session] = await db.insert(sessions).values({ userId, expiresAt }).returning();
    return session;
  }

  static async findSessionUser(sessionId: string) {
    const [row] = await db
      .select({
        expiresAt: sessions.expiresAt,
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarKey: users.avatarKey,
        status: users.status,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(eq(sessions.id, sessionId))
      .limit(1);
    return row;
  }

  static async deleteSession(sessionId: string) {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
  }
}
