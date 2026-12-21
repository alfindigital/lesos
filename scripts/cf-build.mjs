// Build demo publik Cloudflare: nyalakan mode demo (banner + link WA tanpa nomor),
// lalu jalankan build OpenNext. Lintas OS (npm script di Windows memakai cmd.exe).
import { spawnSync } from "node:child_process";

const result = spawnSync("npx", ["opennextjs-cloudflare", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_PUBLIC_DEMO_MODE: "1" },
});

process.exit(result.status ?? 1);
