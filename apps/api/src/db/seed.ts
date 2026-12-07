import { eq, sql } from "drizzle-orm";
import "../lib/env";
import { hashPassword } from "../lib/password";
import { adminCredentialsSchema } from "../modules/auth/dto/register.dto";
import { db } from "./index";
import { users } from "./schema";

type AdminCredentials = ReturnType<typeof adminCredentialsSchema.parse>;

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function resetDatabase() {
  const result = await db.execute(sql`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = current_schema()
  `);

  const tableNames = Array.from(result as unknown as Iterable<{ tablename: string }>).map(
    (row) => row.tablename,
  );

  if (tableNames.length === 0) {
    console.log("No tables to truncate.");
    return;
  }

  await db.execute(
    sql`TRUNCATE TABLE ${sql.join(
      tableNames.map((name) => sql.identifier(name)),
      sql`, `,
    )} RESTART IDENTITY CASCADE`,
  );

  console.log(`Truncated ${tableNames.length} table(s).`);
}

async function insertAdmin(input: AdminCredentials, passwordHash: string) {
  const [user] = await db
    .insert(users)
    .values({
      username: input.username,
      displayName: input.displayName,
      passwordHash,
      status: "active",
      role: "admin",
    })
    .returning({ username: users.username });

  console.log(`Created admin "${user.username}".`);
}

async function main() {
  const input = adminCredentialsSchema.parse({
    username: requireEnv("ADMIN_USERNAME"),
    password: requireEnv("ADMIN_PASSWORD"),
    displayName: process.env.ADMIN_DISPLAY_NAME?.trim() || "Admin",
  });

  if (process.argv.includes("--reset")) {
    const passwordHash = await hashPassword(input.password);
    await resetDatabase();
    await insertAdmin(input, passwordHash);
    return;
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, input.username))
    .limit(1);

  if (existing) {
    const [user] = await db
      .update(users)
      .set({ status: "active", role: "admin" })
      .where(eq(users.id, existing.id))
      .returning({ username: users.username });

    console.log(`Admin "${user.username}" already existed; ensured active/admin.`);
    return;
  }

  await insertAdmin(input, await hashPassword(input.password));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
