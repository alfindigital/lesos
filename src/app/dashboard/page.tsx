"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Zap, 
  Users, 
  Wallet, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  Send,
  Plus,
  Search,
  ExternalLink,
  Phone,
  BookOpen,
  TrendingUp,
  Sparkles
} from "lucide-react";
import { formatRupiah, formatDateIndo, whatsAppUrl } from "@/lib/utils";

interface Student {
  id: string;
  name: string;
  grade: string;
  subject: string;
  parentName: string;
  parentPhone: string;
  packageSessions: number;
  remainingSessions: number;
  packagePrice: number;
  status: string;
}

interface SummaryData {
  tutor: {
    name: string;
    phone: string;
    bankInfo?: string;
  };
  financial: {
    totalSessionsTaught: number;
    totalPaidAmount: number;
    totalPendingAmount: number;
    paidInvoicesCount: number;
    pendingInvoicesCount: number;
  };
  totalStudents: number;
  urgentStudentsCount: number;
  urgentStudents: Student[];
  recentSessions: Array<{
    id: string;
    sessionDate: string;
    topicsCovered: string;
    studentName: string;
    subject: string;
    understandingLevel: string;
    photoUrl?: string;
    shareToken: string;
  }>;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<"all" | "urgent" | "safe">("all");
  const [searchQuery, setSearchQuery] = useState("");

  async function fetchData() {
    try {
      const [sumRes, stdRes] = await Promise.all([
        fetch("/api/tutor/summary"),
        fetch("/api/students"),
      ]);
      if (sumRes.ok) {
        const sumData = await sumRes.json();
        setSummary(sumData);
      }
      if (stdRes.ok) {
        const stdData = await stdRes.json();
        setStudents(stdData);
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-8 h-8 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
          Memuat Workspace...
        </p>
      </div>
    );
  }

  const urgentStudents = students.filter((s) => s.remainingSessions <= 1);
  const safeStudents = students.filter((s) => s.remainingSessions > 1);

  const filteredStudents = students
    .filter((s) => {
      if (filterMode === "urgent") return s.remainingSessions <= 1;
      if (filterMode === "safe") return s.remainingSessions > 1;
      return true;
    })
    .filter(
      (s) =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.grade.toLowerCase().includes(searchQuery.toLowerCase())
    );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. FinTech Hero Balance Card (Mobile & Desktop) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 text-white rounded-[24px] p-5 sm:p-6 shadow-md border border-zinc-800/80">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-medium">
                Pemasukan Les • September 2026
              </span>
            </div>
            <Link
              href="/finances"
              className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
            >
              Rincian SPP &rarr;
            </Link>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-white font-mono">
              {formatRupiah(summary?.financial.totalPaidAmount ?? 0)}
            </div>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              {summary?.financial.paidInvoicesCount ?? 0} invoice lunas terkonfirmasi
            </p>
          </div>

          {/* 3 Inline Micro Stats */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-800/80 text-center sm:text-left">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block font-medium">
                Tagihan Pending
              </span>
              <span className="text-xs sm:text-sm font-bold text-amber-400 truncate block mt-0.5 font-mono">
                {formatRupiah(summary?.financial.totalPendingAmount ?? 0)}
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block font-medium">
                Sesi Selesai
              </span>
              <span className="text-xs sm:text-sm font-bold text-white block mt-0.5 font-mono">
                {summary?.financial.totalSessionsTaught ?? 0} Sesi
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 block font-medium">
                Total Murid
              </span>
              <span className="text-xs sm:text-sm font-bold text-white block mt-0.5 font-mono">
                {students.length} Siswa
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Quick Action Buttons (Thumb-Friendly for Mobile) */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href="/session"
          className="bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white p-3.5 rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2"
        >
          <Zap className="w-4 h-4 fill-white shrink-0" />
          <span className="text-xs font-bold tracking-tight">Catat Selesai Les</span>
        </Link>

        <Link
          href="/students"
          className="bg-white hover:bg-zinc-50 active:scale-[0.98] text-zinc-900 border border-zinc-200/80 p-3.5 rounded-2xl shadow-2xs transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4 text-zinc-600 shrink-0" />
          <span className="text-xs font-semibold tracking-tight">Tambah Murid</span>
        </Link>
      </div>

      {/* 3. Anti-Sungkan Billing Alert Card */}
      {urgentStudents.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 border border-amber-300/80 rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="text-xs font-bold text-amber-950">
                {urgentStudents.length} Murid Memerlukan Perpanjangan Paket
              </h2>
            </div>
            <span className="text-[10px] font-semibold bg-amber-200/60 text-amber-900 px-2 py-0.5 rounded-full">
              Kuota Kritis
            </span>
          </div>
          <p className="text-[11px] text-amber-900/80 leading-relaxed mb-3">
            Kirim pengingat WhatsApp sopan agar orang tua mentransfer biaya perpanjangan sebelum jadwal les berikutnya.
          </p>

          <div className="space-y-2">
            {urgentStudents.map((s) => (
              <div
                key={s.id}
                className="bg-white/90 backdrop-blur-xs p-3 rounded-xl border border-amber-200/70 flex items-center justify-between gap-2 shadow-2xs"
              >
                <div>
                  <h4 className="font-bold text-zinc-950 text-xs">{s.name}</h4>
                  <p className="text-[10px] text-zinc-500">
                    Sisa:{" "}
                    <strong className={s.remainingSessions === 0 ? "text-rose-600" : "text-amber-600"}>
                      {s.remainingSessions} Sesi
                    </strong>{" "}
                    • {s.subject}
                  </p>
                </div>
                <Link
                  href={`/finances?studentId=${s.id}`}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shadow-2xs transition-all shrink-0"
                >
                  <Send className="w-3 h-3" />
                  Kirim WA
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Student Quota Matrix (Mobile Grouped Inset Style) */}
      <div className="bg-white rounded-[22px] border border-zinc-200/70 shadow-2xs overflow-hidden">
        {/* Filter Segmented Control */}
        <div className="p-3.5 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-zinc-950 text-sm tracking-tight">
              Status Kuota Murid
            </h2>
            <Link
              href="/students"
              className="text-[11px] font-semibold text-emerald-700 hover:underline sm:hidden"
            >
              Kelola Semua &rarr;
            </Link>
          </div>

          <div className="flex items-center gap-1 bg-zinc-100 p-1 rounded-xl w-full sm:w-fit text-xs">
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-semibold transition-all text-center ${
                filterMode === "all"
                  ? "bg-white text-zinc-950 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-950"
              }`}
            >
              Semua ({students.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("urgent")}
              className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-semibold transition-all text-center ${
                filterMode === "urgent"
                  ? "bg-amber-600 text-white shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-950"
              }`}
            >
              Perlu Tagihan ({urgentStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("safe")}
              className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-semibold transition-all text-center ${
                filterMode === "safe"
                  ? "bg-white text-zinc-950 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-950"
              }`}
            >
              Aman ({safeStudents.length})
            </button>
          </div>
        </div>

        {/* Student Cards List */}
        <div className="divide-y divide-zinc-100">
          {filteredStudents.length === 0 ? (
            <div className="p-8 text-center text-zinc-400 text-xs">
              Tidak ada murid pada kategori ini.
            </div>
          ) : (
            filteredStudents.map((student) => {
              const isZero = student.remainingSessions <= 0;
              const isUrgent = student.remainingSessions <= 1;

              return (
                <div
                  key={student.id}
                  className="p-4 hover:bg-zinc-50/60 transition-colors flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-zinc-900 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {student.name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-bold text-zinc-950 text-sm">
                            {student.name}
                          </h3>
                          <span className="text-[10px] font-medium bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded">
                            {student.grade}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {student.subject} • Wali: {student.parentName}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 border ${
                        isZero
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : isUrgent
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {isZero ? "Habis (0)" : isUrgent ? "Sisa 1 Sesi" : `${student.remainingSessions} Sesi`}
                    </span>
                  </div>

                  {/* Discrete Segmented Quota Dots */}
                  <div className="space-y-1.5 bg-zinc-50/80 p-2.5 rounded-xl border border-zinc-200/50">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>
                        Sisa: <strong className="text-zinc-950 font-bold">{student.remainingSessions}</strong> dari{" "}
                        {student.packageSessions} Pertemuan
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        {formatRupiah(student.packagePrice)}
                      </span>
                    </div>

                    {/* Segmented Tick Marks */}
                    <div className="flex items-center gap-1 w-full">
                      {Array.from({ length: student.packageSessions }).map((_, idx) => {
                        const isActive = idx < student.remainingSessions;
                        let barColor = "bg-emerald-500";
                        if (isZero) barColor = "bg-rose-500";
                        else if (isUrgent) barColor = "bg-amber-500";

                        return (
                          <div
                            key={idx}
                            className={`h-2 flex-1 rounded-full transition-all ${
                              isActive ? barColor : "bg-zinc-200"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Action Bar per Student */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <a
                      href={whatsAppUrl(student.parentPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-600 hover:text-emerald-700 bg-zinc-100 hover:bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-zinc-200/50 transition-colors"
                    >
                      <Phone className="w-3 h-3 text-emerald-600" />
                      <span>Chat Ortu</span>
                    </a>

                    <div className="flex items-center gap-1.5">
                      {isUrgent && (
                        <Link
                          href={`/finances?studentId=${student.id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-1.5 rounded-xl transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          Tagihan
                        </Link>
                      )}

                      <Link
                        href={`/session?studentId=${student.id}`}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-zinc-950 hover:bg-zinc-800 active:scale-95 text-white px-3 py-1.5 rounded-xl shadow-2xs transition-all"
                      >
                        <Zap className="w-3 h-3 text-emerald-400 fill-emerald-400" />
                        <span>Selesai Les</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 5. Recent Teaching Sessions Feed */}
      {summary && summary.recentSessions.length > 0 && (
        <div className="bg-white rounded-[22px] border border-zinc-200/70 shadow-2xs overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-bold text-zinc-950 text-sm tracking-tight">
              Riwayat e-Raport Terakhir
            </h2>
            <Link
              href="/session"
              className="text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              + Catat Sesi Baru
            </Link>
          </div>

          <div className="divide-y divide-zinc-100">
            {summary.recentSessions.map((session) => (
              <div
                key={session.id}
                className="p-3.5 hover:bg-zinc-50/60 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {session.photoUrl ? (
                    <img
                      src={session.photoUrl}
                      alt={session.studentName}
                      className="w-11 h-11 rounded-xl object-cover border border-zinc-200 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-zinc-100 text-zinc-600 flex items-center justify-center font-bold text-xs shrink-0 border border-zinc-200">
                      {session.studentName[0]}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-zinc-950 text-xs truncate">
                        {session.studentName}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-medium shrink-0">
                        • {formatDateIndo(session.sessionDate)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-600 truncate mt-0.5">
                      📖 {session.topicsCovered}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/r/${session.shareToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 px-2.5 py-1.5 rounded-xl transition-colors shrink-0"
                >
                  <ExternalLink className="w-3 h-3" />
                  Raport
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
