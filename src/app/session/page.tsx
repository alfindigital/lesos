"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Zap, 
  Camera, 
  Check, 
  Copy, 
  ExternalLink, 
  ArrowLeft,
  Calendar,
  Send,
  RefreshCw,
  Image as ImageIcon,
  Sparkles
} from "lucide-react";
import Link from "next/link";
import { formatDateIndo } from "@/lib/utils";

interface Student {
  id: string;
  name: string;
  grade: string;
  subject: string;
  parentPhone: string;
  remainingSessions: number;
  packageSessions: number;
}

interface LogResult {
  id: string;
  shareToken: string;
  reportUrl: string;
  waLink: string;
  remainingSessions: number;
  studentName: string;
  topicsCovered: string;
}

function SessionLoggerContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const preselectedStudentId = searchParams.get("studentId");

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [studentId, setStudentId] = useState(preselectedStudentId || "");
  const [sessionDate, setSessionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [topicsCovered, setTopicsCovered] = useState("");
  const [understandingLevel, setUnderstandingLevel] = useState<
    "excellent" | "good" | "needs_practice"
  >("good");
  const [notes, setNotes] = useState("");
  
  // Photo & Canvas Watermark states
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [watermarking, setWatermarking] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Success modal state
  const [result, setResult] = useState<LogResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadStudents() {
      try {
        const res = await fetch("/api/students");
        if (res.ok) {
          const data = await res.json();
          setStudents(data);
          if (!studentId && data.length > 0) {
            setStudentId(preselectedStudentId || data[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load students:", err);
      } finally {
        setLoading(false);
      }
    }
    loadStudents();
  }, [preselectedStudentId]);

  const selectedStudent = students.find((s) => s.id === studentId);

  const topicPresets = [
    "Latihan Soal Mandiri",
    "Pembahasan PR Sekolah",
    "Persiapan Ulangan Harian",
    "Materi Baru",
    "Review & Drill Rumus",
  ];

  function addTopicPreset(preset: string) {
    if (!topicsCovered) {
      setTopicsCovered(preset);
    } else {
      setTopicsCovered((prev) => `${prev}, ${preset}`);
    }
  }

  // Client-Side Canvas Watermark Processing
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setWatermarking(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDimension = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else if (height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setWatermarking(false);
          return;
        }

        // Draw original scaled image
        ctx.drawImage(img, 0, 0, width, height);

        // Watermark Banner at bottom
        const bannerHeight = Math.max(48, Math.round(height * 0.08));
        ctx.fillStyle = "rgba(9, 9, 11, 0.78)";
        ctx.fillRect(0, height - bannerHeight, width, bannerHeight);

        // Watermark text
        const studentName = selectedStudent?.name || "Murid";
        const dateStr = formatDateIndo(sessionDate);
        const text = `📸 ${studentName} • ${dateStr} • TutorMate Solo OS`;

        ctx.fillStyle = "#ffffff";
        ctx.font = `600 ${Math.max(14, Math.round(bannerHeight * 0.38))}px sans-serif`;
        ctx.textBaseline = "middle";
        ctx.fillText(text, 20, height - bannerHeight / 2);

        // Convert to Blob & Preview
        const finish = (blob: Blob | null) => {
          if (blob) {
            setPhotoBlob(blob);
            setPhotoPreview(URL.createObjectURL(blob));
          }
          setWatermarking(false);
        };
        canvas.toBlob(
          (blob) => {
            // Safari tidak bisa encode WebP dan diam-diam memberi PNG besar: pakai JPEG.
            if (blob && blob.type !== "image/webp") {
              canvas.toBlob(finish, "image/jpeg", 0.85);
              return;
            }
            finish(blob);
          },
          "image/webp",
          0.85
        );
      };
      img.src = event.target?.result as string;
    };

    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId || !topicsCovered.trim()) {
      alert("Harap pilih murid dan isi materi pelajaran.");
      return;
    }

    setSubmitting(true);

    try {
      let photoUrl: string | undefined = undefined;

      if (photoBlob) {
        const formData = new FormData();
        formData.append("file", photoBlob, "session-photo.webp");
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          photoUrl = uploadData.url;
        }
      }

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          sessionDate,
          topicsCovered,
          understandingLevel,
          notes,
          photoUrl,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal mencatat sesi");
      }

      const sessionData: LogResult = await res.json();
      setResult(sessionData);
    } catch (error) {
      alert(`Terjadi kesalahan: ${String(error)}`);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyMessage() {
    if (!result) return;
    const cleanText = decodeURIComponent(
      result.waLink.split("text=")[1] || ""
    );
    navigator.clipboard.writeText(cleanText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-950 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Dashboard
        </Link>
        <span className="text-[11px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/60 px-2.5 py-0.5 rounded-full">
          ⚡ Selesai Les &lt; 30 Detik
        </span>
      </div>

      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-zinc-200/80 shadow-2xs">
        <div className="mb-5 pb-3 border-b border-zinc-100">
          <h1 className="text-lg sm:text-xl font-bold text-zinc-950 tracking-tight">
            Catat Selesai Les & Buat e-Raport
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Otomatis potong 1 kuota murid & buat link laporan WhatsApp berfoto
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. Pilih Murid */}
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">
              Pilih Murid *
            </label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              required
              className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-3 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
            >
              <option value="" disabled>
                -- Pilih Murid --
              </option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.subject}) — Sisa: {s.remainingSessions} dari {s.packageSessions} Sesi
                </option>
              ))}
            </select>
            {selectedStudent && (
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-500 px-1">
                <span>Jenjang: {selectedStudent.grade}</span>
                <span>
                  Sisa Kuota:{" "}
                  <strong
                    className={
                      selectedStudent.remainingSessions <= 1
                        ? "text-rose-600"
                        : "text-emerald-700"
                    }
                  >
                    {selectedStudent.remainingSessions} Sesi
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* 2. Tanggal Sesi */}
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">
              Tanggal Kegiatan
            </label>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
              className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-3 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
            />
          </div>

          {/* 3. Materi Yang Dipelajari */}
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">
              Materi & Aktivitas Belajar Hari Ini *
            </label>
            <textarea
              value={topicsCovered}
              onChange={(e) => setTopicsCovered(e.target.value)}
              placeholder="Contoh: Pecahan Campuran, Latihan 10 soal di buku paket..."
              rows={2}
              required
              className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-3 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
            />
            {/* Quick Topic Presets */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {topicPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => addTopicPreset(preset)}
                  className="text-[11px] bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium px-2.5 py-1 rounded-lg border border-zinc-200/60 transition-colors"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Tingkat Pemahaman */}
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wider mb-2">
              Tingkat Pemahaman Siswa
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setUnderstandingLevel("excellent")}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                  understandingLevel === "excellent"
                    ? "bg-zinc-950 border-zinc-950 text-white font-semibold shadow-xs"
                    : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span className="text-lg">🌟</span>
                <span className="text-xs">Sangat Paham</span>
              </button>

              <button
                type="button"
                onClick={() => setUnderstandingLevel("good")}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                  understandingLevel === "good"
                    ? "bg-zinc-950 border-zinc-950 text-white font-semibold shadow-xs"
                    : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span className="text-lg">✅</span>
                <span className="text-xs">Lancar / Baik</span>
              </button>

              <button
                type="button"
                onClick={() => setUnderstandingLevel("needs_practice")}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                  understandingLevel === "needs_practice"
                    ? "bg-zinc-950 border-zinc-950 text-white font-semibold shadow-xs"
                    : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span className="text-lg">💡</span>
                <span className="text-xs">Butuh Latihan</span>
              </button>
            </div>
          </div>

          {/* 5. Catatan Tambahan (Opsional) */}
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">
              Catatan untuk Orang Tua (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Sangat aktif, sudah mulai percaya diri berhitung..."
              className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-3 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
            />
          </div>

          {/* 6. Foto Sesi & Cap Watermark Otomatis */}
          <div>
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">
              Foto Bukti Sesi (Cap Watermark Otomatis)
            </label>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            {!photoPreview ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={watermarking}
                className="w-full border border-dashed border-zinc-300 hover:border-zinc-900 hover:bg-zinc-50/50 rounded-xl p-5 flex flex-col items-center justify-center gap-1.5 text-zinc-500 transition-colors"
              >
                <Camera className="w-6 h-6 text-zinc-400" />
                <span className="text-xs font-semibold text-zinc-800">
                  {watermarking ? "Memproses Cap Watermark..." : "Ambil Foto / Pilih dari Galeri"}
                </span>
                <span className="text-[11px] text-zinc-400">
                  Otomatis dicap Nama Siswa & Tanggal via Canvas
                </span>
              </button>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-zinc-200">
                <img
                  src={photoPreview}
                  alt="Preview Bukti Sesi"
                  className="w-full h-44 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPhotoPreview(null);
                    setPhotoBlob(null);
                  }}
                  className="absolute top-2 right-2 bg-zinc-950/80 hover:bg-zinc-950 text-white text-[11px] px-2.5 py-1 rounded-lg shadow-2xs"
                >
                  Ganti Foto
                </button>
              </div>
            )}
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            disabled={submitting || watermarking}
            className="w-full bg-zinc-950 hover:bg-zinc-800 active:scale-[0.99] disabled:opacity-50 text-white font-semibold py-3 px-4 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 text-xs"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Menyimpan Sesi & Menghitung Kuota...
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                Selesai Les & Buat Laporan WhatsApp
              </>
            )}
          </button>
        </form>
      </div>

      {/* Success Modal / Action Drawer */}
      {result && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="text-center space-y-1">
              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 border border-emerald-200/60">
                <Check className="w-5 h-5 stroke-[2.5]" />
              </div>
              <h3 className="text-base font-bold text-zinc-950">
                Sesi Berhasil Dicatat!
              </h3>
              <p className="text-xs text-zinc-500">
                Sisa kuota {result.studentName}:{" "}
                <strong className="text-zinc-950 font-bold">
                  {result.remainingSessions} Pertemuan
                </strong>
              </p>
            </div>

            <div className="space-y-2">
              <a
                href={result.waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold py-3 px-4 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 text-xs"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim ke WhatsApp Orang Tua
              </a>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="w-full bg-zinc-100 hover:bg-zinc-200 active:scale-95 text-zinc-800 font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-xs"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Teks Laporan Berhasil Disalin!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Salin Pesan Laporan
                  </>
                )}
              </button>

              <Link
                href={`/r/${result.shareToken}`}
                target="_blank"
                className="w-full border border-zinc-200 hover:bg-zinc-50 text-zinc-600 font-medium py-2 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Pratinjau e-Raport Publik
              </Link>
            </div>

            <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setTopicsCovered("");
                  setNotes("");
                  setPhotoPreview(null);
                  setPhotoBlob(null);
                }}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-900"
              >
                + Catat Sesi Lain
              </button>
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="text-xs font-bold text-zinc-950 hover:underline"
              >
                Ke Dashboard &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="w-8 h-8 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <SessionLoggerContent />
    </Suspense>
  );
}
