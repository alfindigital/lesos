import { drizzle as drizzleD1 } from "drizzle-orm/d1";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "../modules/db/schema";
import { cloudflareEnv } from "./cf";

type Db = LibSQLDatabase<typeof schema>;

let localDb: Db | null = null;
let d1Db: Db | null = null;

/** Lokal: SQLite file (data/tutor.db) atau Turso bila TURSO_DATABASE_URL diisi. */
function openLocalDb(): Db {
  if (localDb) return localDb;
  // require dinamis supaya @libsql/client dan fs tidak ikut ke bundle Cloudflare Worker.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require("fs") as typeof import("fs");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require("path") as typeof import("path");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createClient } = require("@libsql/client") as typeof import("@libsql/client");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { drizzle } = require("drizzle-orm/libsql") as typeof import("drizzle-orm/libsql");

  const dbPath = process.env.TURSO_DATABASE_URL || "file:data/tutor.db";
  if (dbPath.startsWith("file:")) {
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  }
  const client = createClient({ url: dbPath, authToken: process.env.TURSO_AUTH_TOKEN });
  localDb = drizzle(client, { schema });
  return localDb;
}

/** Cloudflare Workers: D1 binding `DB`. API query Drizzle-nya sama (SQLite async). */
function resolveDb(): Db {
  const env = cloudflareEnv();
  if (env?.DB) {
    if (!d1Db) d1Db = drizzleD1(env.DB, { schema }) as unknown as Db;
    return d1Db;
  }
  return openLocalDb();
}

/**
 * `db` dipilih saat dipakai, bukan saat modul dimuat, karena binding D1 baru
 * tersedia di dalam request Cloudflare.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const real = resolveDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
