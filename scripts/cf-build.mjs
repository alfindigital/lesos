// Build Cloudflare lewat OpenNext. Lintas OS (npm script di Windows memakai cmd.exe).
// Mode demo (banner + link WA tanpa nomor) hanya menyala bila wrangler.jsonc berisi LES_OS_DEMO=1.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const demo = /"LES_OS_DEMO"\s*:\s*"1"/.test(readFileSync("wrangler.jsonc", "utf8")) ? "1" : "";

const result = spawnSync("npx", ["opennextjs-cloudflare", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_PUBLIC_DEMO_MODE: demo },
});

process.exit(result.status ?? 1);
