# LesOS (TutorMate)

Aplikasi web untuk guru les privat mandiri: catat sesi mengajar, hitung sisa kuota murid, dan bagikan e-raport ke orang tua lewat link WhatsApp. Orang tua tidak perlu memasang aplikasi.

Lisensi: MIT. Kode terbuka.

## Demo

https://les-os-demo.inovasi-digital.workers.dev

Isinya data contoh. Semua pengunjung melihat data yang sama. Di mode demo, link WhatsApp dibuat tanpa nomor tujuan.

## Fitur

- Catat sesi: pilih murid, materi, tingkat pemahaman, dan foto. Foto diberi watermark di browser (HTML5 Canvas).
- Kuota paket murid: sisa sesi dihitung otomatis dan tidak bisa negatif.
- E-raport publik per murid di `/r/[token]`, bisa dikirim lewat WhatsApp (`wa.me`, nomor dinormalisasi ke format 62xxx).
- Kartu perpanjangan di e-raport saat sisa sesi 1 atau kurang: nomor rekening bisa disalin dan ada tampilan QRIS.
- Invoice dan ringkasan pemasukan lunas vs tertunda.

## Teknologi

Next.js 16, React 19, TypeScript, Tailwind CSS v4, Drizzle ORM dengan SQLite (libSQL). Penyimpanan foto: disk lokal, atau Cloudflare R2/S3 bila variabel lingkungan diisi. Bisa dipasang di Cloudflare Workers (OpenNext) dengan database D1.

## Menjalankan di komputer sendiri

Butuh Node.js dan npm.

```bash
npm install
cp .env.example .env
npx drizzle-kit push        # buat tabel di data/tutor.db
npx tsx src/lib/seed.ts     # isi data contoh (opsional)
npm run dev -- -p 3002
```

Buka http://localhost:3002.

## Menjalankan tes

```bash
npm test            # tes otomatis (tsx src/lib/test-runner.ts)
npm run typecheck   # cek tipe TypeScript
npm run build       # build produksi Next.js
```

## Pasang di Cloudflare Workers (opsional)

Isi `account_id` dan `database_id` di `wrangler.jsonc` dengan milikmu, lalu:

```bash
npx wrangler d1 create les-os-demo
npm run cf:migrate
npm run deploy
npx wrangler secret put LES_OS_PASSWORD
```

Aplikasi menjawab 503 sampai `LES_OS_PASSWORD` diisi. Sesudah itu browser meminta sandi. Nama pengguna boleh apa saja.
Tautan e-raport `/r/[token]` tetap bisa dibuka orang tua tanpa sandi. `npm run dev` di komputer sendiri juga tanpa sandi.

Untuk demo terbuka, tambahkan `"vars": { "LES_OS_DEMO": "1" }` di `wrangler.jsonc`. Semua pengunjung lalu bisa mengubah datanya, jadi isi data contoh saja.

## Keterbatasan

- Satu pemasangan untuk satu guru, dengan satu sandi. Belum ada akun terpisah per guru.
- Untuk beberapa guru, pasang aplikasi dan database sendiri-sendiri.
- Di Cloudflare Workers, foto disimpan di tabel D1 dengan batas 1,5 MB per foto.
- Pengiriman WhatsApp hanya membuka link `wa.me`. Tidak ada pengiriman otomatis lewat API WhatsApp.
- Nomor telepon, nama, dan rekening di data contoh adalah data karangan.
- Cakupan tes baru yang ada di `src/lib/test-runner.ts`.

## Versi siap pakai

Versi hosting siap pakai tersedia. Hubungi lewat GitHub: https://github.com/alfindigital
