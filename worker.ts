// Pintu masuk Worker. OpenNext membaca seluruh isi permintaan sebelum rute berjalan,
// jadi batas ukuran harus diperiksa di sini.
// @ts-ignore Berkas ini baru ada sesudah `npm run cf:build`.
import openNext from "./.open-next/worker.js";
import { readLimitedBody, tooLarge } from "./src/lib/upload-guard";

const worker = {
  async fetch(request: Request, env: unknown, ctx: unknown): Promise<Response> {
    if (request.body) {
      const body = await readLimitedBody(request);
      if (!body) return tooLarge();
      request = new Request(request, { body });
    }
    return openNext.fetch(request, env, ctx);
  },
};

export default worker;
