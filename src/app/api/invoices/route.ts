import { NextResponse } from "next/server";
import {
  getInvoicesByTutor,
  createInvoice,
  markInvoiceAsPaid,
} from "@/modules/billing/billing.service";
import { generateInvoiceWhatsAppLink } from "@/lib/whatsapp";
import { db } from "@/lib/db";
import { tutors } from "@/modules/db/schema";
import { eq } from "drizzle-orm";

import { getCurrentTutorId } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const tutorId = await getCurrentTutorId(req);
    const list = await getInvoicesByTutor(tutorId);

    // Fetch tutor bank info & name
    const tutorRecord = await db
      .select()
      .from(tutors)
      .where(eq(tutors.id, tutorId))
      .limit(1);

    const tutor = tutorRecord[0] || {
      name: "Kak Guru",
      bankInfo: "BCA 0000000001 a/n Kak Guru",
    };

    // Attach WA reminder link for unpaid invoices
    const enhanced = list.map((inv) => {
      const waLink = generateInvoiceWhatsAppLink({
        parentPhone: inv.parentPhone,
        studentName: inv.studentName,
        amount: inv.amount,
        sessionsCount: inv.sessionsAdded,
        bankInfo: tutor.bankInfo,
        tutorName: tutor.name,
      });

      return {
        ...inv,
        waLink,
      };
    });

    return NextResponse.json(enhanced);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tutorId = await getCurrentTutorId(req);
    const body = await req.json();
    const invoice = await createInvoice({
      tutorId,
      studentId: body.studentId,
      amount: Number(body.amount),
      sessionsAdded: Number(body.sessionsAdded) || 8,
    });
    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    const missing = error instanceof Error && ["Student not found", "Invoice not found"].includes(error.message);
    return NextResponse.json({ error: String(error) }, { status: missing ? 404 : 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { invoiceId } = body;
    if (!invoiceId) {
      return NextResponse.json({ error: "Missing invoiceId" }, { status: 400 });
    }

    const updated = await markInvoiceAsPaid(invoiceId, await getCurrentTutorId(req));
    return NextResponse.json(updated);
  } catch (error) {
    const missing = error instanceof Error && ["Student not found", "Invoice not found"].includes(error.message);
    return NextResponse.json({ error: String(error) }, { status: missing ? 404 : 400 });
  }
}
