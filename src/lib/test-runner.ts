import { db } from "./db";
import { tutors, students, sessions, invoices } from "@/modules/db/schema";
import { eq } from "drizzle-orm";
import { createStudent, getStudentById } from "@/modules/students/student.service";
import { logSession, getSessionByToken } from "@/modules/sessions/session.service";
import {
  createInvoice,
  markInvoiceAsPaid,
  getTutorFinancialSummary,
} from "@/modules/billing/billing.service";
import {
  generateSessionReportWhatsAppLink,
  generateInvoiceWhatsAppLink,
} from "./whatsapp";
import { whatsAppUrl } from "./utils";

async function runTests() {
  console.log("🚀 Starting Solo Tutor OS Verification Test Suite...\n");
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, message: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    process.env.TURSO_DATABASE_URL = "file::memory:";
    const { readFileSync } = await import("node:fs");
    const { sql } = await import("drizzle-orm");
    for (const statement of readFileSync("drizzle/0000_init.sql", "utf8").split("--> statement-breakpoint")) {
      if (statement.trim()) await db.run(sql.raw(statement));
    }
    // 0. Setup test tutor
    const testTutorId = "tut_test_01";
    await db
      .insert(tutors)
      .values({
        id: testTutorId,
        name: "Kak Guru",
        phone: "081200000000",
        pin: "123456",
        bankInfo: "BCA 0000000001 a/n Kak Guru",
      })
      .onConflictDoNothing();

    // 1. Test Create Student
    console.log("📋 Testing Student Management...");
    const student = await createStudent({
      tutorId: testTutorId,
      name: "Nathan",
      grade: "Kelas 4 SD",
      subject: "Matematika",
      parentName: "Bunda Rina",
      parentPhone: "081200000001",
      packageSessions: 8,
      packagePrice: 400000,
    });

    assert(student.name === "Nathan", "Murid 'Nathan' berhasil dibuat");
    assert(student.remainingSessions === 8, "Kuota awal sesi tepat 8");

    // 2. Test Log Session & Quota Decrement
    console.log("\n📝 Testing Session Logging & Quota Decrement...");
    const session1 = await logSession({
      studentId: student.id,
      tutorId: testTutorId,
      sessionDate: "2026-09-05",
      topicsCovered: "Pecahan Desimal & Operasi Hitung",
      understandingLevel: "excellent",
      notes: "Sangat fokus dan latihan 10 soal benar semua.",
      photoUrl: "https://r2.storage/nathan-session-1.webp",
    });

    assert(session1.remainingSessions === 7, "Sisa kuota berkurang 1 (jadi 7)");
    assert(typeof session1.shareToken === "string" && session1.shareToken.length > 5, "Token e-raport unik berhasil dibuat");

    // 3. Test Public e-Raport Data Retrieval by Token
    console.log("\n🌐 Testing Public e-Raport Fetching...");
    const raportData = await getSessionByToken(session1.shareToken);
    assert(raportData !== null, "e-Raport dapat diakses via token");
    assert(raportData?.studentName === "Nathan", "Data murid di raport cocok");
    assert(raportData?.tutorName?.includes("Kak Guru") === true, "Nama tutor di raport cocok");

    // 4. Test WhatsApp Link Generator
    console.log("\n📲 Testing WhatsApp Link Generators...");
    const waReportLink = generateSessionReportWhatsAppLink({
      parentPhone: student.parentPhone,
      studentName: student.name,
      date: session1.sessionDate,
      topics: session1.topicsCovered,
      understandingLevel: "excellent",
      notes: session1.notes,
      reportUrl: `https://les.id/r/${session1.shareToken}`,
      tutorName: "Kak Guru",
    });

    assert(waReportLink.startsWith("https://api.whatsapp.com/send?phone=6281200000001"), "Nomor WhatsApp otomatis dinormalisasi ke 62xxx");
    assert(waReportLink.includes("Pecahan"), "Teks pesan memuat materi les");

    // Mode demo publik: link WA tanpa nomor tujuan (nomor contoh bisa milik orang asli)
    const demoLink = whatsAppUrl("081200000001", "Halo Bunda", true);
    assert(!demoLink.includes("phone="), "Mode demo: link WhatsApp tanpa nomor tujuan");
    assert(demoLink === "https://api.whatsapp.com/send?text=Halo%20Bunda", "Mode demo: teks pesan tetap ter-encode");
    assert(
      whatsAppUrl("081200000001", undefined, false) === "https://api.whatsapp.com/send?phone=6281200000001",
      "Mode normal tanpa teks: hanya nomor tujuan"
    );

    // 5. Test Invoice & Auto-Refill Quota on Payment
    console.log("\n💳 Testing Invoicing & Financial Settlement...");
    const invoice = await createInvoice({
      tutorId: testTutorId,
      studentId: student.id,
      amount: 400000,
      sessionsAdded: 8,
    });
    assert(invoice.status === "unpaid", "Status tagihan awal adalah 'unpaid'");

    const paidInvoice = await markInvoiceAsPaid(invoice.id, testTutorId);
    assert(paidInvoice.status === "paid", "Status tagihan berubah jadi 'paid'");

    const updatedStudent = await getStudentById(student.id, testTutorId);
    assert(updatedStudent?.remainingSessions === 15, "Kuota bertambah 8 setelah bayar (7 + 8 = 15)");

    // 6. Test Financial Summary
    console.log("\n📊 Testing Financial Analytics...");
    const summary = await getTutorFinancialSummary(testTutorId);
    assert(summary.totalPaidAmount >= 400000, "Total pemasukan lunas terekap minimal Rp 400.000");
    assert(summary.totalSessionsTaught >= 1, "Total sesi mengajar terekap");

    // 6. Testing Storage Abstraction
    console.log("\n📦 Testing Storage Abstraction...");
    const { uploadFile } = await import("./storage");
    const { readdir, unlink } = await import("fs/promises");
    const filesBefore = (await readdir("public/uploads")).length;
    const dummyBuffer = Buffer.from("test-content-for-storage");
    const uploadRes = await uploadFile(dummyBuffer, "test-doc.txt", "text/plain");
    assert(!!uploadRes.url, "Upload file berhasil menghasilkan URL");
    assert(["local", "r2", "s3"].includes(uploadRes.storageProvider), "Provider storage valid (local/r2/s3)");
    if (uploadRes.storageProvider === "local") await unlink("public/uploads/test-doc.txt");

    // Unggahan tanpa login: hanya foto, dan berkas tidak pernah tampil sebagai halaman web
    console.log("\n🛡️ Testing Upload Safety...");
    const { POST: uploadRoute } = await import("@/app/api/upload/route");
    const { GET: fileRoute } = await import("@/app/api/files/[name]/route");
    const { uploads } = await import("@/modules/db/schema");
    // Foto sah 1x1 piksel.
    const photos: Record<string, Buffer> = {
      jpg: Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDACgcHiMeGSgjISMtKygwPGRBPDc3PHtYXUlkkYCZlo+AjIqgtObDoKrarYqMyP/L2u71////m8H////6/+b9//j/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAABf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AFf/Z", "base64"),
      png: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4IScHAAK2AQU0pnWqAAAAAElFTkSuQmCC", "base64"),
      webp: Buffer.from("UklGRjoAAABXRUJQVlA4IC4AAACwAQCdASoBAAEAAUAmJaACdLoABDAAAP7x3I/4DdfFtMv/vYL/3YL/3YL/WwAA", "base64"),
    };
    const html = Buffer.from("<!doctype html><b>uji</b><script>1</script>");
    const sendFile = (type: string, content: Buffer) => {
      const form = new FormData();
      form.append("file", new Blob([new Uint8Array(content)], { type }), "uji");
      return uploadRoute(new Request("http://localhost/api/upload", { method: "POST", body: form }));
    };
    const removeLocal = async (saved: { provider?: string; fileName?: string }) => {
      if (saved.provider !== "local") return;
      await unlink(`public/uploads/${saved.fileName}`);
    };
    const expectStatus = async (type: string, content: Buffer, status: number, message: string) => {
      const res = await sendFile(type, content);
      await removeLocal(await res.json());
      assert(res.status === status, `${message} (${res.status})`);
    };
    for (const type of ["text/html", "image/svg+xml", "text/html;image/png", ""]) {
      await expectStatus(type, photos.png, 415, `Unggahan bertipe '${type}' ditolak`);
    }
    for (const [type, ext] of [["image/webp", "webp"], ["image/jpeg", "jpg"], ["image/png", "png"]]) {
      const res = await sendFile(type, photos[ext]);
      const saved = await res.json();
      assert(res.status === 201 && saved.fileName.endsWith(`.${ext}`), `Foto ${type} tetap diterima`);
      await removeLocal(saved);
      await expectStatus(type, html, 415, `HTML berlabel ${type} ditolak`);
      await expectStatus(type, Buffer.alloc(0), 400, `Berkas kosong berlabel ${type} ditolak`);
      await expectStatus(type, photos[ext === "png" ? "jpg" : "png"], 415, `Isi yang tidak cocok dengan label ${type} ditolak`);
    }
    await expectStatus("image/jpeg", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), html]), 415, "HTML berawalan tanda JPG ditolak");
    await expectStatus("image/webp", Buffer.from("RIFF<b>1WEBP<script>1</script>"), 415, "HTML berawalan tanda WebP ditolak");
    await expectStatus("image/png", Buffer.concat([photos.png, Buffer.alloc(1_500_000 - photos.png.length)]), 201, "Foto tepat 1.500.000 bita diterima");
    await expectStatus("image/png", Buffer.concat([photos.png, Buffer.alloc(1_500_001 - photos.png.length)]), 413, "Foto 1.500.001 bita ditolak");

    // Isi kebesaran harus ditolak sebelum dibaca penuh, dengan atau tanpa Content-Length.
    const sendLarge = async (headers: Record<string, string>) => {
      const chunk = new Uint8Array(64 * 1024);
      let sent = 0;
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          if (sent >= 8_000_000) return controller.close();
          sent += chunk.length;
          controller.enqueue(chunk);
        },
      });
      const res = await uploadRoute(
        new Request("http://localhost/api/upload", {
          method: "POST",
          headers: { "content-type": "multipart/form-data; boundary=uji", ...headers },
          body,
          duplex: "half",
        } as RequestInit)
      );
      return { status: res.status, sent };
    };
    const declared = await sendLarge({ "content-length": "8000000" });
    assert(declared.status === 413 && declared.sent <= 64 * 1024, `Content-Length kebesaran ditolak tanpa membaca isi (${declared.status}, ${declared.sent} bita)`);
    const undeclared = await sendLarge({});
    assert(undeclared.status === 413 && undeclared.sent < 2_000_000, `Isi kebesaran tanpa Content-Length dihentikan di tengah (${undeclared.status}, ${undeclared.sent} bita)`);

    assert((await readdir("public/uploads")).length === filesBefore, "Tes tidak meninggalkan berkas unggahan");

    const oldName = "img_ujiLamaHtml1.jpg";
    await db.delete(uploads).where(eq(uploads.name, oldName));
    await db.insert(uploads).values({ name: oldName, contentType: "text/html", data: Buffer.from("<b>uji</b>") });
    const served = await fileRoute(new Request(`http://localhost/api/files/${oldName}`), {
      params: Promise.resolve({ name: oldName }),
    });
    await db.delete(uploads).where(eq(uploads.name, oldName));
    assert(served.headers.get("content-type") === "image/jpeg", "Berkas lama bertipe HTML disajikan sebagai gambar");
    assert(served.headers.get("x-content-type-options") === "nosniff", "Browser dilarang menebak tipe berkas");

    // 7. Testing Multi-Tenant Auth Context
    console.log("\n🔐 Testing Multi-Tenant Auth Session Resolver...");
    const { getCurrentTutorId, DEFAULT_TUTOR_ID } = await import("./auth");
    const defaultResolved = await getCurrentTutorId();
    assert(defaultResolved === DEFAULT_TUTOR_ID, "Default tutor ID fallback bekerja sempurna");

    const mockReq = new Request("http://localhost:3000/api/students", {
      headers: { "x-tutor-id": "tut_custom_99" },
    });
    const customResolved = await getCurrentTutorId(mockReq);
    assert(customResolved === DEFAULT_TUTOR_ID, "Identitas guru tetap");

    const detail = await import("../app/api/students/[id]/route");
    const roster = await import("../app/api/students/route");
    const billing = await import("../app/api/invoices/route");
    const lessons = await import("../app/api/sessions/route");
    const summaryRoute = await import("../app/api/tutor/summary/route");
    const other = "other";
    await db.insert(tutors).values({ id: other, name: "B", phone: "dummy", pin: "dummy" });
    const foreign = await createStudent({ ...student, tutorId: other });
    const bill = await createInvoice({ tutorId: other, studentId: foreign.id, amount: 1, sessionsAdded: 1 });
    const context = (id: string) => ({ params: Promise.resolve({ id }) });
    const request = (body: object) => new Request("https://local/", {
      method: "POST", body: JSON.stringify({ ...body, tutorId: other }),
    });
    const own = await roster.POST(request(student));
    assert((await own.json()).tutorId === testTutorId, "Abaikan tutorId murid");
    const localPayload = { studentId: student.id, amount: 1, topicsCovered: "A" };
    assert((await (await billing.POST(request(localPayload))).json()).tutorId === testTutorId, "Abaikan tutorId tagihan");
    assert((await (await lessons.POST(request(localPayload))).json()).tutorId === testTutorId, "Abaikan tutorId sesi");
    const payload = { studentId: foreign.id, amount: 1, topicsCovered: "A" };
    assert((await billing.POST(request(payload))).status === 404, "Tagihan murid lain");
    assert((await lessons.POST(request(payload))).status === 404, "Sesi murid lain");
    assert((await billing.PATCH(request({ invoiceId: bill.id }))).status === 404, "Bayar tagihan lain");
    for (const method of ["GET", "PATCH", "DELETE"] as const) {
      const response = await detail[method](request({ name: "B" }), context(foreign.id));
      assert(response.status === 404, method + " murid lain");
    }
    const before = await (await detail.GET(request({}), context(student.id))).json();
    await detail.PATCH(request({ id: "changed", createdAt: 0, remainingSessions: 99, status: "inactive" }), context(student.id));
    const after = await (await detail.GET(request({}), context(student.id))).json();
    assert(JSON.stringify(before) === JSON.stringify(after) && before.id === student.id, "Kolom terlindungi");
    const adjusted = await detail.PATCH(request({ delta: 1 }), context(student.id));
    assert((await adjusted.json()).remainingSessions === before.remainingSessions + 1, "Tombol kuota");
    assert(!("pin" in (await (await summaryRoute.GET(request({}))).json()).tutor), "Ringkasan tanpa PIN");

    assert((await detail.PATCH(request({ delta: 99 }), context(student.id))).status === 400, "Tolak lompatan kuota");
    const { guard } = await import("./guard");
    const check = async (path: string, password = "", demo = "", auth = "", mode = "production", site = "") => {
      const req = new Request("https://local" + path, {
        method: site ? "POST" : "GET", headers: { authorization: auth, "sec-fetch-site": site },
      });
      return (await guard(req, password, demo, mode))?.status ?? 200;
    };
    assert(await check("/", "", "1") === 200, "Demo terbuka");
    assert(await check("/api/students", "abc") === 401, "Tanpa sandi");
    assert(await check("/", "abc", "", "Basic " + btoa("a:bad")) === 401, "Sandi salah");
    assert(await check("/", "abc", "", "Basic " + btoa("a:abc")) === 200, "Sandi benar");
    const login = "Basic " + btoa("a:abc");
    assert(await check("/api/students", "abc", "", login, "production", "cross-site") === 403, "Tolak kiriman situs lain");
    assert(await check("/api/students", "abc", "", login, "production", "same-origin") === 200, "Kiriman situs sendiri");
    assert(await check("/") === 503, "Produksi tanpa sandi");
    assert(await check("/", "", "", "", "development") === 200, "Dev terbuka");
    assert(await check("/r/example") === 200 && await check("/_next/static/a.js") === 200, "Laporan dan aset");

    // Teardown test data
    await db.delete(sessions).where(eq(sessions.studentId, student.id));
    await db.delete(invoices).where(eq(invoices.studentId, student.id));
    await db.delete(students).where(eq(students.id, student.id));

    console.log(`\n========================================`);
    console.log(`🎉 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error("💥 Test execution crashed with error:", error);
    process.exit(1);
  }
}

runTests();
