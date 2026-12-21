import { NextResponse } from "next/server";
import { getStudentsByTutorId, createStudent } from "@/modules/students/student.service";

import { getCurrentTutorId } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const tutorId = await getCurrentTutorId(req);
    const data = await getStudentsByTutorId(tutorId);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const tutorId = await getCurrentTutorId(req);
    const body = await req.json();
    const newStudent = await createStudent({
      tutorId: body.tutorId || tutorId,
      name: body.name,
      grade: body.grade || "Umum",
      subject: body.subject,
      parentName: body.parentName,
      parentPhone: body.parentPhone,
      packageSessions: Number(body.packageSessions) || 8,
      packagePrice: Number(body.packagePrice) || 400000,
    });
    return NextResponse.json(newStudent, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 400 });
  }
}
