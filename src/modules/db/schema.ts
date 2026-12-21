import { sqliteTable, text, integer, index, blob } from "drizzle-orm/sqlite-core";

export const tutors = sqliteTable("tutors", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(),
  pin: text("pin").notNull(),
  bankInfo: text("bank_info"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const students = sqliteTable(
  "students",
  {
    id: text("id").primaryKey(),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => tutors.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    grade: text("grade").notNull(),
    subject: text("subject").notNull(),
    parentName: text("parent_name").notNull(),
    parentPhone: text("parent_phone").notNull(),
    packageSessions: integer("package_sessions").notNull().default(8),
    remainingSessions: integer("remaining_sessions").notNull().default(8),
    packagePrice: integer("package_price").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("idx_students_tutor").on(table.tutorId),
  ]
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => tutors.id, { onDelete: "cascade" }),
    sessionDate: text("session_date").notNull(),
    topicsCovered: text("topics_covered").notNull(),
    understandingLevel: text("understanding_level").notNull().default("good"),
    notes: text("notes"),
    photoUrl: text("photo_url"),
    shareToken: text("share_token").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("idx_sessions_student").on(table.studentId),
    index("idx_sessions_token").on(table.shareToken),
  ]
);

export const invoices = sqliteTable(
  "invoices",
  {
    id: text("id").primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    tutorId: text("tutor_id")
      .notNull()
      .references(() => tutors.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    sessionsAdded: integer("sessions_added").notNull().default(8),
    status: text("status").notNull().default("unpaid"), // unpaid | paid
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("idx_invoices_tutor_status").on(table.tutorId, table.status),
  ]
);

// Foto bukti belajar saat berjalan di Cloudflare (demo). Lokal tetap memakai public/uploads.
export const uploads = sqliteTable("uploads", {
  name: text("name").primaryKey(),
  contentType: text("content_type").notNull(),
  data: blob("data", { mode: "buffer" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
