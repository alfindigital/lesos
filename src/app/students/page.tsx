"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Users, 
  Plus, 
  Search, 
  Phone, 
  Zap, 
  Wallet, 
  Trash2, 
  X,
  Send,
  AlertCircle
} from "lucide-react";
import { formatRupiah, whatsAppUrl } from "@/lib/utils";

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

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states for new student
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [subject, setSubject] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [packageSessions, setPackageSessions] = useState(8);
  const [packagePrice, setPackagePrice] = useState(400000);

  async function loadStudents() {
    try {
      const res = await fetch("/api/students");
      if (res.ok) {
        const data = await res.json();
        setStudents(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !parentPhone || !subject) {
      alert("Harap lengkapi nama murid, nomor WhatsApp ortu, dan mata pelajaran.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          grade: grade || "Umum",
          subject,
          parentName: parentName || `Ortu ${name}`,
          parentPhone,
          packageSessions: Number(packageSessions),
          packagePrice: Number(packagePrice),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menambah murid");
      }

      setShowAddModal(false);
      setName("");
      setGrade("");
      setSubject("");
      setParentName("");
      setParentPhone("");
      setPackageSessions(8);
      setPackagePrice(400000);
      await loadStudents();
    } catch (error) {
      alert(String(error));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdjustQuota(studentId: string, delta: number) {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;

    const newRemaining = Math.max(0, student.remainingSessions + delta);
    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remainingSessions: newRemaining }),
      });

      if (res.ok) {
        setStudents((prev) =>
          prev.map((s) =>
            s.id === studentId ? { ...s, remainingSessions: newRemaining } : s
          )
        );
      }
    } catch (err) {
      alert("Gagal mengubah kuota sesi");
    }
  }

  async function handleDeleteStudent(studentId: string, studentName: string) {
    if (!confirm(`Hapus data murid "${studentName}"? Semua riwayat sesi dan tagihan terkait akan terhapus.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/students/${studentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setStudents((prev) => prev.filter((s) => s.id !== studentId));
      }
    } catch (err) {
      alert("Gagal menghapus data murid");
    }
  }

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.subject.toLowerCase().includes(search.toLowerCase()) ||
      s.parentName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-100 border border-zinc-200/70 font-semibold px-2 py-0.5 rounded-md">
              Direktori Murid
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 tracking-tight mt-1">
            Data Murid & Paket Belajar
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Kelola rincian paket, nomor WhatsApp wali murid, dan kontrol kuota sesi
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 bg-zinc-950 hover:bg-zinc-800 active:scale-95 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-2xs transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Murid Baru
        </button>
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari murid, mata pelajaran, atau wali..."
          className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl pl-10 pr-4 py-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none shadow-2xs"
        />
      </div>

      {/* Students List */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="w-8 h-8 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-10 text-center space-y-3 shadow-2xs">
          <div className="w-12 h-12 bg-zinc-100 rounded-full flex items-center justify-center mx-auto text-zinc-400">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-zinc-900 text-sm">Tidak Ada Data Murid</h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            {search ? "Tidak ditemukan murid dengan kata kunci tersebut." : "Tambahkan murid pertamamu untuk mulai mencatat sesi belajar."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((student) => {
            const isZero = student.remainingSessions <= 0;
            const isUrgent = student.remainingSessions <= 1;

            return (
              <div
                key={student.id}
                className="bg-white rounded-2xl border border-zinc-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-zinc-300 transition-all"
              >
                <div className="space-y-3">
                  {/* Top info */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-zinc-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {student.name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                      <div>
                        <h2 className="font-bold text-zinc-950 text-sm">
                          {student.name}
                        </h2>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] bg-zinc-100 text-zinc-700 font-medium px-2 py-0.5 rounded-md border border-zinc-200/60">
                            {student.grade}
                          </span>
                          <span className="text-[11px] bg-zinc-100 text-zinc-700 font-medium px-2 py-0.5 rounded-md border border-zinc-200/60">
                            {student.subject}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteStudent(student.id, student.name)}
                      className="text-zinc-300 hover:text-rose-600 p-1 rounded-lg transition-colors"
                      title="Hapus Murid"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Parent info */}
                  <div className="bg-zinc-50/70 p-2.5 rounded-xl border border-zinc-200/60 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-zinc-400 block text-[10px]">Wali Murid:</span>
                      <span className="font-medium text-zinc-800">{student.parentName}</span>
                    </div>
                    <a
                      href={whatsAppUrl(student.parentPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 bg-white border border-zinc-200 text-zinc-800 font-semibold px-2.5 py-1 rounded-lg hover:bg-zinc-50 text-[11px] shadow-2xs"
                    >
                      <Phone className="w-3 h-3 text-emerald-600" />
                      {student.parentPhone}
                    </a>
                  </div>

                  {/* Discrete Segmented Quota Engine */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span>
                        Sisa Kuota: <strong className="text-zinc-950">{student.remainingSessions}</strong> dari{" "}
                        {student.packageSessions} Pertemuan
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400">
                        {formatRupiah(student.packagePrice)}
                      </span>
                    </div>

                    {/* Segmented Ticks */}
                    <div className="flex items-center gap-1 w-full">
                      {Array.from({ length: student.packageSessions }).map((_, idx) => {
                        const isActive = idx < student.remainingSessions;
                        let pillBg = "bg-emerald-500";
                        if (isZero) pillBg = "bg-rose-500";
                        else if (isUrgent) pillBg = "bg-amber-500";

                        return (
                          <div
                            key={idx}
                            className={`h-2 flex-1 rounded-full transition-all ${
                              isActive ? pillBg : "bg-zinc-200/80"
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Quick +/- Quota Overrides */}
                    <div className="flex items-center justify-between pt-1 text-[11px] text-zinc-500">
                      <span>Koreksi Manual:</span>
                      <div className="flex items-center gap-1 bg-zinc-100/80 p-0.5 rounded-lg border border-zinc-200/60">
                        <button
                          type="button"
                          onClick={() => handleAdjustQuota(student.id, -1)}
                          className="w-5 h-5 bg-white hover:bg-zinc-200 rounded text-zinc-700 font-bold flex items-center justify-center text-xs shadow-2xs"
                          title="Kurangi 1 Sesi"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold px-1.5">{student.remainingSessions}</span>
                        <button
                          type="button"
                          onClick={() => handleAdjustQuota(student.id, 1)}
                          className="w-5 h-5 bg-white hover:bg-zinc-200 rounded text-zinc-700 font-bold flex items-center justify-center text-xs shadow-2xs"
                          title="Tambah 1 Sesi"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                  <Link
                    href={`/session?studentId=${student.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 active:scale-95 text-white py-2 px-3 rounded-xl shadow-2xs transition-all"
                  >
                    <Zap className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                    Catat Selesai Les
                  </Link>
                  <Link
                    href={`/finances?studentId=${student.id}`}
                    className="inline-flex items-center justify-center gap-1 text-xs font-semibold bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 py-2 px-3 rounded-xl transition-colors"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    Tagihan
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl border border-zinc-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-950">
                Tambah Murid Privat Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                  Nama Murid *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Nathan Raditya"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                    Kelas / Jenjang
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Kelas 4 SD"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                    Mata Pelajaran *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Matematika"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                  Nama Orang Tua / Wali
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Bunda Rina"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                  Nomor WhatsApp Wali Murid *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Contoh: 081200000002"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                    Pertemuan / Paket
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={packageSessions}
                    onChange={(e) => setPackageSessions(Number(e.target.value))}
                    className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                    Tarif Paket (Rp)
                  </label>
                  <input
                    type="number"
                    step={10000}
                    value={packagePrice}
                    onChange={(e) => setPackagePrice(Number(e.target.value))}
                    className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-800 px-3 py-2 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-zinc-950 hover:bg-zinc-800 active:scale-95 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-2xs transition-all"
                >
                  {submitting ? "Menyimpan..." : "Simpan Data Murid"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
