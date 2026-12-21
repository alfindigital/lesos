"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { 
  Wallet, 
  CheckCircle2, 
  Clock, 
  Send, 
  Plus, 
  Check, 
  X, 
  RefreshCw,
  CreditCard,
  Building
} from "lucide-react";
import { formatRupiah, formatDateIndo } from "@/lib/utils";

interface Invoice {
  id: string;
  amount: number;
  sessionsAdded: number;
  status: "unpaid" | "paid";
  paidAt: string | null;
  createdAt: string;
  studentId: string;
  studentName: string;
  parentName: string;
  parentPhone: string;
  waLink: string;
}

interface Student {
  id: string;
  name: string;
  packagePrice: number;
  packageSessions: number;
}

function FinancesContent() {
  const searchParams = useSearchParams();
  const preselectedStudentId = searchParams.get("studentId");

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<"all" | "unpaid" | "paid">("all");

  // Create invoice modal
  const [showModal, setShowModal] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(preselectedStudentId || "");
  const [amount, setAmount] = useState(400000);
  const [sessionsAdded, setSessionsAdded] = useState(8);
  const [creating, setCreating] = useState(false);
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);

  async function loadData() {
    try {
      const [invRes, stdRes] = await Promise.all([
        fetch("/api/invoices"),
        fetch("/api/students"),
      ]);
      if (invRes.ok) {
        const invData = await invRes.json();
        setInvoices(invData);
      }
      if (stdRes.ok) {
        const stdData = await stdRes.json();
        setStudents(stdData);
        if (preselectedStudentId) {
          const match = stdData.find((s: Student) => s.id === preselectedStudentId);
          if (match) {
            setSelectedStudentId(match.id);
            setAmount(match.packagePrice);
            setSessionsAdded(match.packageSessions);
            setShowModal(true);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [preselectedStudentId]);

  function handleStudentSelect(id: string) {
    setSelectedStudentId(id);
    const match = students.find((s) => s.id === id);
    if (match) {
      setAmount(match.packagePrice);
      setSessionsAdded(match.packageSessions);
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStudentId || !amount) {
      alert("Pilih murid dan isi jumlah tagihan.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentId,
          amount: Number(amount),
          sessionsAdded: Number(sessionsAdded),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal membuat tagihan");
      }

      setShowModal(false);
      await loadData();
    } catch (error) {
      alert(String(error));
    } finally {
      setCreating(false);
    }
  }

  async function handleMarkPaid(invoiceId: string) {
    if (!confirm("Tandai tagihan ini LUNAS? Kuota sesi murid akan otomatis bertambah.")) {
      return;
    }

    setMarkingPaidId(invoiceId);
    try {
      const res = await fetch("/api/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });

      if (!res.ok) {
        throw new Error("Gagal mengupdate status tagihan");
      }

      await loadData();
    } catch (err) {
      alert(String(err));
    } finally {
      setMarkingPaidId(null);
    }
  }

  const totalPaid = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.amount, 0);

  const totalUnpaid = invoices
    .filter((i) => i.status === "unpaid")
    .reduce((sum, i) => sum + i.amount, 0);

  const filteredInvoices = invoices.filter((inv) => {
    if (filterTab === "unpaid") return inv.status === "unpaid";
    if (filterTab === "paid") return inv.status === "paid";
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-100 border border-zinc-200/70 font-semibold px-2 py-0.5 rounded-md">
              Manajemen Finansial
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 tracking-tight mt-1">
            Keuangan & Tagihan SPP
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Lacak pemasukan les lunas, tagihan tertunda, dan kirim pengingat transfer sopan
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center gap-2 bg-zinc-950 hover:bg-zinc-800 active:scale-95 text-white px-4 py-2.5 rounded-xl font-semibold text-xs shadow-2xs transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          Buat Tagihan Baru
        </button>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-3 md:gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Total Pemasukan Lunas
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950">
            {formatRupiah(totalPaid)}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">
            {invoices.filter((i) => i.status === "paid").length} transaksi lunas
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Menunggu Pembayaran
            </span>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/60">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-bold tracking-tight text-amber-600">
            {formatRupiah(totalUnpaid)}
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">
            {invoices.filter((i) => i.status === "unpaid").length} tagihan belum dibayar
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 bg-zinc-100/90 p-1 rounded-xl border border-zinc-200/60 w-fit text-xs">
        <button
          type="button"
          onClick={() => setFilterTab("all")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
            filterTab === "all"
              ? "bg-white text-zinc-950 font-semibold shadow-2xs"
              : "text-zinc-600 hover:text-zinc-950"
          }`}
        >
          Semua ({invoices.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab("unpaid")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
            filterTab === "unpaid"
              ? "bg-amber-600 text-white font-semibold shadow-2xs"
              : "text-zinc-600 hover:text-zinc-950"
          }`}
        >
          Menunggu ({invoices.filter((i) => i.status === "unpaid").length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab("paid")}
          className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
            filterTab === "paid"
              ? "bg-white text-zinc-950 font-semibold shadow-2xs"
              : "text-zinc-600 hover:text-zinc-950"
          }`}
        >
          Lunas ({invoices.filter((i) => i.status === "paid").length})
        </button>
      </div>

      {/* Invoice List */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[30vh]">
          <div className="w-8 h-8 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center space-y-2 shadow-2xs">
          <p className="text-xs font-semibold text-zinc-800">Tidak ada tagihan pada filter ini</p>
          <p className="text-[11px] text-zinc-500">Buat tagihan baru saat murid memerlukan perpanjangan kuota.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredInvoices.map((inv) => {
            const isPaid = inv.status === "paid";

            return (
              <div
                key={inv.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  isPaid
                    ? "bg-white border-zinc-200/80 shadow-2xs"
                    : "bg-amber-50/40 border-amber-200/80 shadow-2xs"
                } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-zinc-950 text-sm">{inv.studentName}</h3>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        isPaid
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                          : "bg-amber-100 text-amber-800 border-amber-300/70"
                      }`}
                    >
                      {isPaid ? "Lunas" : "Menunggu Pembayaran"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">
                    Wali: <strong className="text-zinc-800">{inv.parentName}</strong> ({inv.parentPhone})
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Paket: +{inv.sessionsAdded} Pertemuan • Dibuat: {formatDateIndo(new Date(inv.createdAt).toISOString().split("T")[0])}
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <div className="text-base sm:text-lg font-bold text-zinc-950">
                    {formatRupiah(inv.amount)}
                  </div>

                  <div className="flex items-center gap-2">
                    {!isPaid && (
                      <>
                        <a
                          href={inv.waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl shadow-2xs transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          Kirim WA
                        </a>

                        <button
                          type="button"
                          onClick={() => handleMarkPaid(inv.id)}
                          disabled={markingPaidId === inv.id}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-white px-3 py-1.5 rounded-xl shadow-2xs transition-colors"
                        >
                          {markingPaidId === inv.id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Check className="w-3 h-3 text-emerald-400" />
                          )}
                          Tandai Lunas
                        </button>
                      </>
                    )}
                    {isPaid && (
                      <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/60 font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Lunas (+{inv.sessionsAdded} Sesi)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Invoice Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl border border-zinc-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-950">
                Buat Tagihan SPP Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-zinc-400 hover:text-zinc-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                  Pilih Murid *
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => handleStudentSelect(e.target.value)}
                  required
                  className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                >
                  <option value="" disabled>
                    -- Pilih Murid --
                  </option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                  Jumlah Pertemuan Ditambahkan
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={sessionsAdded}
                  onChange={(e) => setSessionsAdded(Number(e.target.value))}
                  className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 uppercase mb-1">
                  Nominal Tagihan (Rp) *
                </label>
                <input
                  type="number"
                  step={10000}
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full bg-white border border-zinc-200 text-zinc-900 text-xs rounded-xl p-2.5 focus:ring-1 focus:ring-zinc-900 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-zinc-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="text-xs font-semibold text-zinc-500 hover:text-zinc-800 px-3 py-2 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="bg-zinc-950 hover:bg-zinc-800 active:scale-95 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-2xs transition-all"
                >
                  {creating ? "Membuat Tagihan..." : "Buat Tagihan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FinancesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="w-8 h-8 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <FinancesContent />
    </Suspense>
  );
}
