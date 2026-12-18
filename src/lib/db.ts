import "server-only";
import { readdir, readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const CLAIMS_TABLE = `
create table if not exists claims (
  product_id text primary key,
  claimer_name text not null,
  claimed_at timestamptz not null default now(),
  constraint claims_name_length check (char_length(claimer_name) between 1 and 40)
)`;

const ADMIN_SETTINGS_TABLE = `
create table if not exists admin_settings (
  id text primary key,
  session_key text not null
)`;

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
// The platform sets CURSOR_APP_ID wherever the app is published, and nowhere else.
const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
// On globalThis, not in module variables: dev servers such as Next.js load this
// module more than once and reload it on edits, and each copy must share one database.
const cache = globalThis as unknown as {
  dbPool?: pg.Pool;
  dbReady?: Promise<void>;
  dbLocal?: Promise<PGlite>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== "") {
    cache.dbPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    await ensurePostgres(cache.dbPool);
    return (await cache.dbPool.query(text, params)).rows as T[];
  }
  // A build on the host can briefly run without DATABASE_URL, and the platform builds
  // it again, so only the published server refuses.
  const building =
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build";
  if (published && !building) {
    throw new Error(
      "DATABASE_URL is not set: declare the database in cursor-app.json and publish again",
    );
  }
  cache.dbLocal ??= startLocal().catch((error: unknown) => {
    cache.dbLocal = undefined;
    throw error;
  });
  return (await (await cache.dbLocal).query<T>(text, params)).rows;
}

async function ensurePostgres(pool: pg.Pool): Promise<void> {
  // The table statement is idempotent, so a new server can apply it even when
  // the build step did not. Do not log the connection.
  cache.dbReady ??= applySchema(pool).catch((error: unknown) => {
    cache.dbReady = undefined;
    throw error;
  });
  await cache.dbReady;
}

async function applySchema(pool: pg.Pool): Promise<void> {
  await pool.query(CLAIMS_TABLE);
  await pool.query(ADMIN_SETTINGS_TABLE);
  const files = (await readdir("migrations").catch(() => [] as string[]))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    await pool.query(await readFile(`migrations/${file}`, "utf8"));
  }
}

async function startLocal(): Promise<PGlite> {
  // Loaded only for local development. The published app uses Postgres and
  // must not open this module while it is starting.
  const { PGlite } = await import("@electric-sql/pglite");
  // Two processes writing one PGlite folder corrupt it, and production builds run
  // several workers, so production builds and servers get a fresh in-memory database.
  const db = new PGlite(process.env.NODE_ENV === "production" ? undefined : ".pglite");
  try {
    await db.exec("create table if not exists schema_migrations (name text primary key)");
    await db.exec(CLAIMS_TABLE);
    await db.exec(ADMIN_SETTINGS_TABLE);
    const done = new Set(
      (await db.query<{ name: string }>("select name from schema_migrations")).rows.map(
        (row) => row.name,
      ),
    );
    const files = (await readdir("migrations").catch(() => [] as string[]))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    for (const file of files.filter((name) => !done.has(name))) {
      const migration = await readFile(`migrations/${file}`, "utf8");
      await db.transaction(async (tx) => {
        await tx.exec(migration);
        await tx.query("insert into schema_migrations (name) values ($1)", [file]);
      });
    }
    return db;
  } catch (error) {
    // Close it so the next query's retry is the only PGlite open on the folder.
    await db.close().catch(() => undefined);
    throw error;
  }
}
