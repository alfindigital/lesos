import { db } from "./db";
import { tutors, students, sessions, invoices } from "@/modules/db/schema";
import { nanoid } from "nanoid";

export async function seedDatabase() {
  console.log("🌱 Seeding realistic data for TutorMate...");

  // Clear existing test data
  await db.delete(sessions);
  await db.delete(invoices);
  await db.delete(students);
  await db.delete(tutors);

  // 1. Setup Tutor
  const tutorId = "tut_test_01";
  await db.insert(tutors).values({
    id: tutorId,
    name: "Kak Guru Contoh",
    phone: "081200000001",
    pin: "123456",
    bankInfo: "BCA 0000000001 a/n Guru Contoh",
  });

  // 2. Realistic Diverse Students
  const studentData = [
    {
      id: "std_01",
      tutorId,
      name: "Nathan Raditya",
      grade: "Kelas 4 SD",
      subject: "Matematika",
      parentName: "Bunda Rina",
      parentPhone: "081200000002",
      packageSessions: 8,
      remainingSessions: 2, // Low quota: warning state
      packagePrice: 400000,
      status: "active",
    },
    {
      id: "std_02",
      tutorId,
      name: "Alyssa Putri",
      grade: "Kelas 8 SMP",
      subject: "Bahasa Inggris",
      parentName: "Pak Hendra",
      parentPhone: "081200000003",
      packageSessions: 8,
      remainingSessions: 6, // Healthy quota: green state
      packagePrice: 500000,
      status: "active",
    },
    {
      id: "std_03",
      tutorId,
      name: "Bima Sena",
      grade: "Kelas 11 SMA",
      subject: "Fisika & Matematika IPA",
      parentName: "Ibu Dewi",
      parentPhone: "081200000004",
      packageSessions: 8,
      remainingSessions: 0, // Exhausted quota: red alert state
      packagePrice: 650000,
      status: "active",
    },
    {
      id: "std_04",
      tutorId,
      name: "Kayla Khansa",
      grade: "TK B / Pra-SD",
      subject: "Calistung & Fonik",
      parentName: "Bunda Maya",
      parentPhone: "081200000005",
      packageSessions: 10,
      remainingSessions: 8, // Healthy quota
      packagePrice: 450000,
      status: "active",
    },
    {
      id: "std_05",
      tutorId,
      name: "Daffa Arkan",
      grade: "Kelas 6 SD",
      subject: "Persiapan Ujian Sekolah",
      parentName: "Pak Budi",
      parentPhone: "081200000006",
      packageSessions: 8,
      remainingSessions: 1, // Critical quota: Anti-Sungkan billing trigger
      packagePrice: 450000,
      status: "active",
    },
  ];

  await db.insert(students).values(studentData);

  // 3. Realistic Completed Sessions
  const sampleSessions = [
    {
      id: `ses_${nanoid(8)}`,
      studentId: "std_01",
      tutorId,
      sessionDate: "2026-09-06",
      topicsCovered: "Pecahan Desimal & Latihan Perkalian Bersusun",
      understandingLevel: "excellent",
      notes: "Nathan sangat fokus hari ini, pengerjaan 10 soal cerita desimal selesai tanpa bantuan.",
      photoUrl: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop&q=80",
      shareToken: "NLMzBMEScgyT",
    },
    {
      id: `ses_${nanoid(8)}`,
      studentId: "std_02",
      tutorId,
      sessionDate: "2026-09-05",
      topicsCovered: "Past Tense vs Present Perfect Drilling & Speaking Practice",
      understandingLevel: "good",
      notes: "Percakapan sudah lancar, perlu pengulangan di irregular verbs (bring/brought, caught).",
      photoUrl: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=800&auto=format&fit=crop&q=80",
      shareToken: "A70ZSH_DhOru",
    },
    {
      id: `ses_${nanoid(8)}`,
      studentId: "std_04",
      tutorId,
      sessionDate: "2026-09-04",
      topicsCovered: "Membaca Suku Kata Terbuka 'ba-bi-bu' & Menulis Angka 1-20",
      understandingLevel: "excellent",
      notes: "Kayla sangat ceria dan antusias merangkai kartu huruf menjadi kata sederhana.",
      photoUrl: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=80",
      shareToken: "3gEYl3_YljaG",
    },
    {
      id: `ses_${nanoid(8)}`,
      studentId: "std_05",
      tutorId,
      sessionDate: "2026-09-03",
      topicsCovered: "Bedah Soal Try Out Matematika: Bangun Ruang & Debit Air",
      understandingLevel: "needs_practice",
      notes: "Konsep debit sudah paham, tapi perlu lebih teliti dalam konversi satuan dm³ ke liter.",
      photoUrl: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80",
      shareToken: "Aje8DmbQfYmU",
    },
  ];

  await db.insert(sessions).values(sampleSessions);

  // 4. Invoices
  const sampleInvoices = [
    {
      id: `inv_${nanoid(8)}`,
      tutorId,
      studentId: "std_03",
      amount: 650000,
      sessionsAdded: 8,
      status: "unpaid",
      createdAt: new Date("2026-09-05T10:00:00Z"),
    },
    {
      id: `inv_${nanoid(8)}`,
      tutorId,
      studentId: "std_05",
      amount: 450000,
      sessionsAdded: 8,
      status: "unpaid",
      createdAt: new Date("2026-09-06T09:30:00Z"),
    },
    {
      id: `inv_${nanoid(8)}`,
      tutorId,
      studentId: "std_02",
      amount: 500000,
      sessionsAdded: 8,
      status: "paid",
      paidAt: new Date("2026-08-25T14:00:00Z"),
      createdAt: new Date("2026-08-24T10:00:00Z"),
    },
    {
      id: `inv_${nanoid(8)}`,
      tutorId,
      studentId: "std_01",
      amount: 400000,
      sessionsAdded: 8,
      status: "paid",
      paidAt: new Date("2026-08-20T11:00:00Z"),
      createdAt: new Date("2026-08-19T08:00:00Z"),
    },
  ];

  await db.insert(invoices).values(sampleInvoices);

  console.log("✅ Seed completed successfully with 5 diverse students, 4 sessions, and 4 invoices!");
}

// Auto-run if invoked directly
if (require.main === module || process.argv[1]?.includes("seed")) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
