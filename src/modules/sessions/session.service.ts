import { db } from "@/lib/db";
import { sessions, students, tutors } from "../db/schema";
import { and, eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

export interface LogSessionInput {
  studentId: string;
  tutorId: string;
  sessionDate: string;
  topicsCovered: string;
  understandingLevel: "excellent" | "good" | "needs_practice";
  notes?: string;
  photoUrl?: string;
}

export async function logSession(input: LogSessionInput) {
  const sessionId = `ses_${nanoid(10)}`;
  const shareToken = nanoid(12);

  const student = await db
    .select()
    .from(students)
    .where(and(eq(students.id, input.studentId), eq(students.tutorId, input.tutorId)))
    .limit(1);

  if (!student || student.length === 0) {
    throw new Error("Student not found");
  }

  // 1. Catat sesi belajar
  const newSession = {
    id: sessionId,
    studentId: input.studentId,
    tutorId: input.tutorId,
    sessionDate: input.sessionDate,
    topicsCovered: input.topicsCovered,
    understandingLevel: input.understandingLevel,
    notes: input.notes || null,
    photoUrl: input.photoUrl || null,
    shareToken,
  };

  await db.insert(sessions).values(newSession);

  // 2. Potong kuota sesi murid (tidak boleh minus)
  const currentQuota = student[0].remainingSessions;
  const newQuota = Math.max(0, currentQuota - 1);

  await db
    .update(students)
    .set({ remainingSessions: newQuota })
    .where(and(eq(students.id, input.studentId), eq(students.tutorId, input.tutorId)));

  return {
    ...newSession,
    remainingSessions: newQuota,
    studentName: student[0].name,
    parentPhone: student[0].parentPhone,
  };
}

export async function getSessionByToken(token: string) {
  const result = await db
    .select({
      sessionId: sessions.id,
      sessionDate: sessions.sessionDate,
      topicsCovered: sessions.topicsCovered,
      understandingLevel: sessions.understandingLevel,
      notes: sessions.notes,
      photoUrl: sessions.photoUrl,
      shareToken: sessions.shareToken,
      createdAt: sessions.createdAt,
      studentName: students.name,
      studentGrade: students.grade,
      subject: students.subject,
      remainingSessions: students.remainingSessions,
      packagePrice: students.packagePrice,
      packageSessions: students.packageSessions,
      tutorName: tutors.name,
      tutorPhone: tutors.phone,
      bankInfo: tutors.bankInfo,
    })
    .from(sessions)
    .innerJoin(students, and(eq(sessions.studentId, students.id), eq(students.tutorId, sessions.tutorId)))
    .innerJoin(tutors, eq(sessions.tutorId, tutors.id))
    .where(eq(sessions.shareToken, token))
    .limit(1);

  return result[0] || null;
}

export async function getSessionsByTutor(tutorId: string) {
  return await db
    .select({
      id: sessions.id,
      sessionDate: sessions.sessionDate,
      topicsCovered: sessions.topicsCovered,
      understandingLevel: sessions.understandingLevel,
      notes: sessions.notes,
      photoUrl: sessions.photoUrl,
      shareToken: sessions.shareToken,
      studentName: students.name,
      subject: students.subject,
      createdAt: sessions.createdAt,
    })
    .from(sessions)
    .innerJoin(students, and(eq(sessions.studentId, students.id), eq(students.tutorId, sessions.tutorId)))
    .where(eq(sessions.tutorId, tutorId))
    .orderBy(desc(sessions.createdAt));
}
