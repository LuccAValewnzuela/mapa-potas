import { and, asc, eq, type SQL } from "drizzle-orm";
import { db } from "../../db";
import { users } from "../../db/schema";
import type { UserQuery } from "./models/user-query";

const userColumns = {
  id: users.id,
  username: users.username,
  displayName: users.displayName,
  avatarKey: users.avatarKey,
  isPlaceholder: users.isPlaceholder,
  status: users.status,
  role: users.role,
  createdAt: users.createdAt,
  claimedAt: users.claimedAt,
  reviewedAt: users.reviewedAt,
  reviewedBy: users.reviewedBy,
  createdBy: users.createdBy,
};

export class UsersRepository {
  static async getUsers(query: UserQuery = {}) {
    const filters: SQL[] = [];
    if (query.id) filters.push(eq(users.id, query.id));
    if (query.username) filters.push(eq(users.username, query.username));
    if (query.status) filters.push(eq(users.status, query.status));
    if (query.role) filters.push(eq(users.role, query.role));
    if (query.placeholder !== undefined) {
      filters.push(eq(users.isPlaceholder, query.placeholder));
    }

    return db
      .select(userColumns)
      .from(users)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(asc(users.username));
  }

  static async insertPlaceholder(input: { username: string; createdBy: string }) {
    const [user] = await db
      .insert(users)
      .values({
        username: input.username,
        displayName: input.username,
        passwordHash: null,
        isPlaceholder: true,
        status: "pending",
        role: "member",
        createdBy: input.createdBy,
      })
      .returning(userColumns);
    return user;
  }

  static async reviewUser(id: string, status: "active" | "rejected", reviewedBy: string) {
    const [user] = await db
      .update(users)
      .set({ status, reviewedAt: new Date(), reviewedBy })
      .where(eq(users.id, id))
      .returning(userColumns);
    return user;
  }

  static async updateAvatar(id: string, avatarKey: string | null) {
    const [user] = await db
      .update(users)
      .set({ avatarKey })
      .where(eq(users.id, id))
      .returning(userColumns);
    return user;
  }
}
