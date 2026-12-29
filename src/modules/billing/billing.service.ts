import { getStudentById } from "../students/student.service";
import { db } from "@/lib/db";
import { invoices, students, sessions, tutors } from "../db/schema";
import { and, eq, desc } from "drizzle-orm";
import { nanoid } from "nanoid";

export interface CreateInvoiceInput {
  tutorId: string;
  studentId: string;
  amount: number;
  sessionsAdded: number;
}

export async function createInvoice(input: CreateInvoiceInput) {
  if (!await getStudentById(input.studentId, input.tutorId)) throw new Error("Student not found");
  const invoiceId = `inv_${nanoid(10)}`;

  const newInvoice = {
    id: invoiceId,
    tutorId: input.tutorId,
    studentId: input.studentId,
    amount: input.amount,
    sessionsAdded: input.sessionsAdded || 8,
    status: "unpaid",
  };

  await db.insert(invoices).values(newInvoice);
  return newInvoice;
}

export async function markInvoiceAsPaid(invoiceId: string, tutorId: string) {
  const existing = await db
    .select()
    .from(invoices)
    .where(and(eq(invoices.id, invoiceId), eq(invoices.tutorId, tutorId)))
    .limit(1);

  if (!existing || existing.length === 0) {
    throw new Error("Invoice not found");
  }

  const invoice = existing[0];
  const student = await getStudentById(invoice.studentId, tutorId);
  if (!student) throw new Error("Invoice not found");
  if (invoice.status === "paid") {
    return invoice; // Sudah lunas
  }

  // 1. Update status tagihan jadi PAID
  const now = new Date();
  await db
    .update(invoices)
    .set({
      status: "paid",
      paidAt: now,
    })
    .where(and(eq(invoices.id, invoiceId), eq(invoices.tutorId, tutorId)));

  // 2. Tambahkan kuota sesi murid
  await db.update(students)
    .set({ remainingSessions: student.remainingSessions + invoice.sessionsAdded })
    .where(and(eq(students.id, invoice.studentId), eq(students.tutorId, tutorId)));

  return { ...invoice, status: "paid", paidAt: now };
}

export async function getInvoicesByTutor(tutorId: string) {
  return await db
    .select({
      id: invoices.id,
      amount: invoices.amount,
      sessionsAdded: invoices.sessionsAdded,
      status: invoices.status,
      paidAt: invoices.paidAt,
      createdAt: invoices.createdAt,
      studentId: students.id,
      studentName: students.name,
      parentName: students.parentName,
      parentPhone: students.parentPhone,
    })
    .from(invoices)
    .innerJoin(students, and(eq(invoices.studentId, students.id), eq(students.tutorId, tutorId)))
    .where(eq(invoices.tutorId, tutorId))
    .orderBy(desc(invoices.createdAt));
}

export async function getTutorFinancialSummary(tutorId: string) {
  const allInvoices = await db
    .select()
    .from(invoices)
    .where(eq(invoices.tutorId, tutorId));

  const allSessions = await db
    .select()
    .from(sessions)
    .where(eq(sessions.tutorId, tutorId));

  let totalPaidAmount = 0;
  let totalPendingAmount = 0;
  let paidCount = 0;
  let pendingCount = 0;

  for (const inv of allInvoices) {
    if (inv.status === "paid") {
      totalPaidAmount += inv.amount;
      paidCount++;
    } else {
      totalPendingAmount += inv.amount;
      pendingCount++;
    }
  }

  return {
    totalSessionsTaught: allSessions.length,
    totalPaidAmount,
    totalPendingAmount,
    paidInvoicesCount: paidCount,
    pendingInvoicesCount: pendingCount,
  };
}
