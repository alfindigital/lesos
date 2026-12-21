import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSessionByToken } from "@/modules/sessions/session.service";
import { formatDateIndo, whatsAppUrl } from "@/lib/utils";
import { 
  CheckCircle2, 
  Calendar, 
  BookOpen, 
  MessageCircle, 
  Award, 
  Sparkles,
  Heart
} from "lucide-react";
import { RenewalPaymentCard } from "@/components/RenewalPaymentCard";

interface PageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const session = await getSessionByToken(token);

  if (!session) {
    return {
      title: "e-Raport Tidak Ditemukan — TutorMate",
    };
  }

  return {
    title: `e-Raport: ${session.studentName} — ${session.subject}`,
    description: `Laporan kegiatan belajar ${session.studentName} bersama ${session.tutorName}. Tanggal: ${formatDateIndo(session.sessionDate)}.`,
    openGraph: {
      title: `e-Raport Belajar: ${session.studentName}`,
      description: `Materi: ${session.topicsCovered} | Dibimbing oleh ${session.tutorName}`,
      images: session.photoUrl ? [{ url: session.photoUrl }] : [],
    },
  };
}

export default async function PublicRaportPage({ params }: PageProps) {
  const { token } = await params;
  const session = await getSessionByToken(token);

  if (!session) {
    notFound();
  }

  const formattedDate = formatDateIndo(session.sessionDate);

  const levelBadge = {
    excellent: {
      emoji: "🌟",
      label: "Sangat Paham & Mandiri",
      color: "bg-emerald-50 text-emerald-800 border-emerald-200/70",
    },
    good: {
      emoji: "✅",
      label: "Lancar & Memahami Materi",
      color: "bg-teal-50 text-teal-800 border-teal-200/70",
    },
    needs_practice: {
      emoji: "💡",
      label: "Perlu Latihan Tambahan",
      color: "bg-amber-50 text-amber-800 border-amber-200/70",
    },
  }[session.understandingLevel as "excellent" | "good" | "needs_practice"] || {
    emoji: "✅",
    label: "Lancar & Memahami Materi",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200/70",
  };

  return (
    <div className="min-h-screen bg-zinc-100 py-4 sm:py-8 px-3.5 sm:px-4 flex justify-center items-start">
      <div className="w-full max-w-md space-y-4">
        {/* Main Certificate Card */}
        <div className="bg-white rounded-[26px] shadow-sm border border-zinc-200/70 overflow-hidden">
          {/* Header Banner */}
          <div className="bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-6 text-white text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-36 h-36 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-md border border-white/10 px-3 py-1 rounded-full text-[11px] font-mono tracking-wider uppercase font-semibold mb-3 text-emerald-300">
                <Sparkles className="w-3.5 h-3.5" />
                e-Raport Les Privat
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white">{session.studentName}</h1>
              <p className="text-zinc-400 text-xs mt-0.5">
                {session.studentGrade} • Les {session.subject}
              </p>
            </div>
          </div>

          {/* Session Overview Bar */}
          <div className="bg-zinc-50 border-b border-zinc-100 px-5 py-3 flex items-center justify-between text-xs text-zinc-600">
            <div className="flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-1 font-semibold text-zinc-900">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{session.tutorName}</span>
            </div>
          </div>

          {/* Content Body */}
          <div className="p-5 sm:p-6 space-y-4">
            {/* Photo with Watermark */}
            {session.photoUrl && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  Dokumentasi Kegiatan Belajar
                </span>
                <div className="rounded-2xl overflow-hidden border border-zinc-200/80 shadow-2xs">
                  <img
                    src={session.photoUrl}
                    alt={`Dokumentasi Belajar ${session.studentName}`}
                    className="w-full h-auto max-h-72 object-cover"
                  />
                </div>
              </div>
            )}

            {/* Understanding Level */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Tingkat Pemahaman Hari Ini
              </span>
              <div
                className={`p-3.5 rounded-2xl border font-bold text-xs flex items-center gap-2.5 ${levelBadge.color}`}
              >
                <span className="text-lg">{levelBadge.emoji}</span>
                <span>{levelBadge.label}</span>
              </div>
            </div>

            {/* Topics Covered */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Materi Yang Dipelajari
              </span>
              <div className="p-3.5 bg-zinc-50 rounded-2xl border border-zinc-200/60 text-zinc-800 text-xs leading-relaxed font-medium">
                {session.topicsCovered}
              </div>
            </div>

            {/* Notes */}
            {session.notes && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  Catatan dari Guru
                </span>
                <div className="p-3.5 bg-amber-50/40 rounded-2xl border border-amber-200/60 text-amber-950 text-xs leading-relaxed italic">
                  &ldquo;{session.notes}&rdquo;
                </div>
              </div>
            )}

            {/* Quota Tracker for Parents */}
            <div className="bg-zinc-50 p-4 rounded-2xl border border-zinc-200/60 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-zinc-400 block font-semibold uppercase">
                  Sisa Kuota Belajar Ananda
                </span>
                <span className="text-sm sm:text-base font-bold text-zinc-950 font-mono">
                  {session.remainingSessions} Sesi Tersisa
                </span>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  session.remainingSessions <= 1
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {session.remainingSessions <= 1 ? "Perlu Perpanjangan" : "Aktif"}
              </span>
            </div>

            {/* Instant Renewal & QRIS Payment Card */}
            <RenewalPaymentCard
              studentName={session.studentName}
              tutorName={session.tutorName}
              tutorPhone={session.tutorPhone}
              remainingSessions={session.remainingSessions}
              packageSessions={session.packageSessions ?? 8}
              packagePrice={session.packagePrice ?? 400000}
              bankInfo={session.bankInfo}
            />
          </div>

          {/* Footer CTA */}
          <div className="p-4 sm:p-5 bg-zinc-50/80 border-t border-zinc-100">
            <a
              href={whatsAppUrl(
                session.tutorPhone,
                `Halo ${session.tutorName}, saya sudah melihat e-raport ${session.studentName} untuk tanggal ${formattedDate}. Terima kasih!`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold py-3 px-4 rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 text-xs"
            >
              <MessageCircle className="w-4 h-4" />
              Balas Pesan ke {session.tutorName}
            </a>
          </div>
        </div>

        {/* Branding Footer */}
        <div className="text-center text-zinc-400 text-[10px] py-1 flex items-center justify-center gap-1 font-medium">
          <span>Dibuat dengan</span>
          <Heart className="w-3 h-3 text-rose-500 fill-rose-500 inline" />
          <span>oleh TutorMate Solo Tutor OS</span>
        </div>
      </div>
    </div>
  );
}
