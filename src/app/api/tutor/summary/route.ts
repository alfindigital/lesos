import { NextResponse } from "next/server";
import { getTutorFinancialSummary } from "@/modules/billing/billing.service";
import { getStudentsByTutorId } from "@/modules/students/student.service";
import { getSessionsByTutor } from "@/modules/sessions/session.service";
import { db } from "@/lib/db";
import { tutors } from "@/modules/db/schema";
import { eq } from "drizzle-orm";

import { getCurrentTutorId } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const tutorId = await getCurrentTutorId(req);
    const [financial, allStudents, allSessions, tutorRecord] = await Promise.all([
      getTutorFinancialSummary(tutorId),
      getStudentsByTutorId(tutorId),
      getSessionsByTutor(tutorId),
      db.select({ id: tutors.id, name: tutors.name, phone: tutors.phone, bankInfo: tutors.bankInfo, createdAt: tutors.createdAt }).from(tutors).where(eq(tutors.id, tutorId)).limit(1),
    ]);

    const tutor = tutorRecord[0] || {
      id: tutorId,
      name: "Kak Guru",
      phone: "081200000000",
      bankInfo: "BCA 0000000001 a/n Kak Guru",
    };

    // Filter students with low quota (<= 1 session left)
    const urgentStudents = allStudents.filter(
      (s) => s.status === "active" && s.remainingSessions <= 1
    );

    return NextResponse.json({
      tutor,
      financial,
      totalStudents: allStudents.length,
      urgentStudentsCount: urgentStudents.length,
      urgentStudents,
      recentSessions: allSessions.slice(0, 5),
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
