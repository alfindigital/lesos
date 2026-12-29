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

    const paidInvoice = await markInvoiceAsPaid(invoice.id);
    assert(paidInvoice.status === "paid", "Status tagihan berubah jadi 'paid'");

    const updatedStudent = await getStudentById(student.id);
    assert(updatedStudent?.remainingSessions === 15, "Kuota bertambah 8 setelah bayar (7 + 8 = 15)");

    // 6. Test Financial Summary
    console.log("\n📊 Testing Financial Analytics...");
    const summary = await getTutorFinancialSummary(testTutorId);
    assert(summary.totalPaidAmount >= 400000, "Total pemasukan lunas terekap minimal Rp 400.000");
    assert(summary.totalSessionsTaught >= 1, "Total sesi mengajar terekap");

    // 6. Testing Storage Abstraction
    console.log("\n📦 Testing Storage Abstraction...");
    const { uploadFile } = await import("./storage");
    const dummyBuffer = Buffer.from("test-content-for-storage");
    const uploadRes = await uploadFile(dummyBuffer, "test-doc.txt", "text/plain");
    assert(!!uploadRes.url, "Upload file berhasil menghasilkan URL");
    assert(["local", "r2", "s3"].includes(uploadRes.storageProvider), "Provider storage valid (local/r2/s3)");

    // Unggahan tanpa login: hanya foto, dan berkas tidak pernah tampil sebagai halaman web
    console.log("\n🛡️ Testing Upload Safety...");
    const { POST: uploadRoute } = await import("@/app/api/upload/route");
    const { GET: fileRoute } = await import("@/app/api/files/[name]/route");
    const { uploads } = await import("@/modules/db/schema");
    const sendFile = (type: string) => {
      const form = new FormData();
      form.append("file", new Blob(["<b>uji</b>"], { type }), "uji");
      return uploadRoute(new Request("http://localhost/api/upload", { method: "POST", body: form }));
    };
    for (const type of ["text/html", "image/svg+xml", "text/html;image/png", ""]) {
      assert((await sendFile(type)).status === 415, `Unggahan bertipe '${type}' ditolak`);
    }
    for (const [type, ext] of [["image/webp", "webp"], ["image/jpeg", "jpg"], ["image/png", "png"]]) {
      const res = await sendFile(type);
      const saved = await res.json();
      assert(res.status === 201 && saved.fileName.endsWith(`.${ext}`), `Foto ${type} tetap diterima`);
      if (saved.storageProvider === "local") {
        const { unlink } = await import("fs/promises");
        await unlink(`public/uploads/${saved.fileName}`);
      }
    }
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
    assert(customResolved === "tut_custom_99", "Header 'x-tutor-id' berhasil meng-override tutor ID");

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
