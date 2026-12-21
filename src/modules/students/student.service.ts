import { db } from "@/lib/db";
import { students, tutors } from "../db/schema";
import { eq, desc } from "drizzle-orm";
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

export async function getStudentById(id: string) {
  const result = await db.select().from(students).where(eq(students.id, id)).limit(1);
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

export async function updateStudentRemainingQuota(studentId: string, delta: number) {
  const student = await getStudentById(studentId);
  if (!student) throw new Error("Student not found");

  const newQuota = Math.max(0, student.remainingSessions + delta);
  await db
    .update(students)
    .set({ remainingSessions: newQuota })
    .where(eq(students.id, studentId));

  return newQuota;
}

export async function updateStudent(
  id: string,
  data: Partial<CreateStudentInput> & { status?: string; remainingSessions?: number }
) {
  await db.update(students).set(data).where(eq(students.id, id));
  return await getStudentById(id);
}

export async function deleteStudent(id: string) {
  await db.delete(students).where(eq(students.id, id));
  return { success: true };
}

