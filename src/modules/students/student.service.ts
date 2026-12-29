import { db } from "@/lib/db";
import { students, tutors } from "../db/schema";
import { and, eq, desc, sql } from "drizzle-orm";
import { nanoid } from "nanoid";

export interface CreateStudentInput {
  tutorId: string;
  name: string;
  grade: string;
  subject: string;
  parentName: string;
  parentPhone: string;
  packageSessions: number;
  packagePrice: number;
}

export async function getStudentsByTutorId(tutorId: string) {
  return await db
    .select()
    .from(students)
    .where(eq(students.tutorId, tutorId))
    .orderBy(desc(students.createdAt));
}

export async function getStudentById(id: string, tutorId: string) {
  const result = await db.select().from(students).where(ownedStudent(id, tutorId)).limit(1);
  return result[0] || null;
}

export async function createStudent(input: CreateStudentInput) {
  const id = `std_${nanoid(10)}`;
  const newStudent = {
    id,
    tutorId: input.tutorId,
    name: input.name,
    grade: input.grade,
    subject: input.subject,
    parentName: input.parentName,
    parentPhone: input.parentPhone,
    packageSessions: input.packageSessions || 8,
    remainingSessions: input.packageSessions || 8,
    packagePrice: input.packagePrice,
    status: "active",
  };

  await db.insert(students).values(newStudent);
  return newStudent;
}

function ownedStudent(id: string, tutorId: string) {
  return and(eq(students.id, id), eq(students.tutorId, tutorId));
}

// Formulir hanya menyediakan tombol kuota +1 dan -1.
export async function updateStudent(id: string, tutorId: string, delta: unknown) {
  if (delta !== 1 && delta !== -1) {
    if (!await getStudentById(id, tutorId)) return null;
    throw new Error("Perubahan kuota tidak valid.");
  }
  const [updated] = await db.update(students)
    .set({ remainingSessions: sql`max(0, ${students.remainingSessions} + ${delta})` })
    .where(ownedStudent(id, tutorId)).returning();
  return updated;
}

export async function deleteStudent(id: string, tutorId: string) {
  const [deleted] = await db.delete(students).where(ownedStudent(id, tutorId)).returning({ id: students.id });
  return deleted;
}
