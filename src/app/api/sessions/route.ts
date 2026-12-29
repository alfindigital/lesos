import { NextResponse } from "next/server";
import { logSession, getSessionsByTutor } from "@/modules/sessions/session.service";
import { generateSessionReportWhatsAppLink } from "@/lib/whatsapp";

import { getCurrentTutorId } from "@/lib/auth";
import { db } from "@/lib/db";
import { tutors } from "@/modules/db/schema";
import { eq } from "drizzle-orm";

export async function GET(req: Request) {
  try {
    const tutorId = await getCurrentTutorId(req);
    const data = await getSessionsByTutor(tutorId);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tutorId = await getCurrentTutorId(req);
    const body = await req.json();

    // Look up tutor name
    const tutorRecord = await db
      .select({ name: tutors.name })
      .from(tutors)
      .where(eq(tutors.id, tutorId))
      .limit(1);
    const tutorName = tutorRecord[0]?.name || "Kak Guru";

    const result = await logSession({
      studentId: body.studentId,
      tutorId,
      sessionDate: body.sessionDate || new Date().toISOString().split("T")[0],
      topicsCovered: body.topicsCovered,
      understandingLevel: body.understandingLevel || "good",
      notes: body.notes,
      photoUrl: body.photoUrl,
    });

    // Generate origin URL
    const origin = req.headers.get("origin") || "http://localhost:3000";
    const reportUrl = `${origin}/r/${result.shareToken}`;

    const waLink = generateSessionReportWhatsAppLink({
      parentPhone: result.parentPhone,
      studentName: result.studentName,
      date: result.sessionDate,
      topics: result.topicsCovered,
      understandingLevel: result.understandingLevel as any,
      notes: result.notes,
      reportUrl,
      tutorName,
    });

    return NextResponse.json({ ...result, reportUrl, waLink }, { status: 201 });
  } catch (error) {
    const missing = error instanceof Error && ["Student not found", "Invoice not found"].includes(error.message);
    return NextResponse.json({ error: String(error) }, { status: missing ? 404 : 400 });
  }
}
