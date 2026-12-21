import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { drizzle } from "drizzle-orm/d1";

/** Tipe binding D1 diambil dari Drizzle, tanpa file tipe runtime Cloudflare yang besar. */
type D1Database = Parameters<typeof drizzle>[0];

/** Binding Cloudflare yang dipakai les-os (lihat wrangler.jsonc). */
export interface LesOsCloudflareEnv {
  DB: D1Database;
}

/**
 * Mengembalikan binding Cloudflare saat berjalan di Workers, atau null saat
 * berjalan lokal (next dev, next build, npm test). Lokal tetap memakai SQLite file.
 */
export function cloudflareEnv(): LesOsCloudflareEnv | null {
  try {
    const { env } = getCloudflareContext();
    const bindings = env as Partial<LesOsCloudflareEnv>;
    return bindings.DB ? (bindings as LesOsCloudflareEnv) : null;
  } catch {
    return null;
  }
}
