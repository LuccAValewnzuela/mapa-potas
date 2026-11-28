import "../lib/env";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function isNeonPooler(databaseUrl: string) {
  try {
    return new URL(databaseUrl).hostname.includes("-pooler");
  } catch {
    return databaseUrl.includes("-pooler");
  }
}

const databaseUrl = process.env.DATABASE_URL!;
const client = postgres(
  databaseUrl,
  isNeonPooler(databaseUrl) ? { max: 1, prepare: false } : undefined,
);

export const db = drizzle(client, { schema });
