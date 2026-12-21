import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/modules/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL || "file:data/tutor.db",
  },
});
