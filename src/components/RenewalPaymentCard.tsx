"use client";

import { useState } from "react";
import { Copy, Check, QrCode, CreditCard, MessageCircle, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { formatRupiah, whatsAppUrl } from "@/lib/utils";

interface RenewalPaymentCardProps {
  studentName: string;
  tutorName: string;
  tutorPhone: string;
  remainingSessions: number;
  packageSessions: number;
  packagePrice: number;
  bankInfo?: string | null;
}

export function RenewalPaymentCard({
  studentName,
  tutorName,
  tutorPhone,
  remainingSessions,
  packageSessions,
  packagePrice,
  bankInfo,
}: RenewalPaymentCardProps) {
  const [copied, setCopied] = useState(false);
  const [showQris, setShowQris] = useState(false);
  const [isExpanded, setIsExpanded] = useState(remainingSessions <= 1);

  // Extract account number from bankInfo if possible (e.g., "BCA 0000000001 a/n Guru Contoh")
  const rawBankText = bankInfo || "BCA 0000000001 a/n Tutor";
  const numMatch = rawBankText.match(/\b\d{8,16}\b/);
  const accountNumber = numMatch ? numMatch[0] : "";

  const handleCopy = () => {
    if (accountNumber) {
      navigator.clipboard.writeText(accountNumber);
    } else {
      navigator.clipboard.writeText(rawBankText);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isLowQuota = remainingSessions <= 1;
  const waConfirmMsg = (
    `Halo ${tutorName}, saya sudah transfer untuk perpanjangan paket les ananda ${studentName} (${packageSessions} sesi - ${formatRupiah(
      packagePrice
    )}). Berikut bukti transfernya:`
  );

  return (
    <div
      className={`rounded-2xl border transition-all ${
        isLowQuota
          ? "border-amber-300/80 bg-linear-to-b from-amber-50/70 to-orange-50/40 shadow-xs"
          : "border-zinc-200/80 bg-zinc-50/50"
      }`}
    >
      {/* Header Toggle */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-4 flex items-center justify-between cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center ${
              isLowQuota ? "bg-amber-500 text-white" : "bg-zinc-200 text-zinc-700"
            }`}
          >
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-zinc-900">
                {isLowQuota ? "Perpanjang Kuota Les Ananda" : "Info Pembayaran / Perpanjangan"}
              </span>
              {isLowQuota && (
                <span className="bg-amber-100 text-amber-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                  Prioritas
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 font-medium">
              {isLowQuota
                ? `Sisa ${remainingSessions} sesi • Perpanjang ${packageSessions} sesi baru`
                : `Paket ${packageSessions} sesi • ${formatRupiah(packagePrice)}`}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label={isExpanded ? "Tutup rincian pembayaran" : "Buka rincian pembayaran"}
          className="text-zinc-400 hover:text-zinc-600 p-1"
        >
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-4 pb-4 pt-1 space-y-3.5 border-t border-amber-200/40 text-xs">
          {/* Price & Package Info */}
          <div className="bg-white/80 backdrop-blur-xs p-3 rounded-xl border border-zinc-200/70 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">
                Biaya Perpanjangan
              </span>
              <span className="text-sm font-bold text-zinc-900">
                {formatRupiah(packagePrice)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Jumlah</span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                +{packageSessions} Sesi Baru
              </span>
            </div>
          </div>

          {/* Bank Transfer Details with 1-Click Copy */}
          <div className="bg-white/90 p-3 rounded-xl border border-zinc-200/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                Rekening Tujuan Transfer
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200/80 transition-all active:scale-95"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Salin Rekening</span>
                  </>
                )}
              </button>
            </div>
            <div className="font-mono font-bold text-zinc-900 text-xs sm:text-sm bg-zinc-50 p-2.5 rounded-lg border border-zinc-200/60 break-all select-all">
              {rawBankText}
            </div>
          </div>

          {/* QRIS Accordion / View */}
          <div className="bg-white/90 rounded-xl border border-zinc-200/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowQris(!showQris)}
              className="w-full p-2.5 flex items-center justify-between hover:bg-zinc-50/70 transition-colors"
            >
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-600" />
                <span className="font-bold text-zinc-800 text-[11px]">
                  {showQris ? "Sembunyikan QRIS Pembayaran" : "Tampilkan QRIS Pembayaran"}
                </span>
              </div>
              <span className="text-[10px] text-emerald-600 font-semibold">
                {showQris ? "Tutup" : "Buka QR"}
              </span>
            </button>

            {showQris && (
              <div className="p-4 bg-zinc-50/90 border-t border-zinc-100 flex flex-col items-center text-center space-y-2.5">
                <div className="bg-white p-3 rounded-2xl border-2 border-emerald-600 shadow-sm inline-block">
                  {/* Generated clean SVG QRIS representation */}
                  <svg
                    className="w-44 h-44"
                    viewBox="0 0 100 100"
                    fill="currentColor"
                  >
                    {/* Top-left marker */}
                    <rect x="10" y="10" width="26" height="26" rx="4" fill="#09090b" />
                    <rect x="15" y="15" width="16" height="16" rx="2" fill="#ffffff" />
                    <rect x="19" y="19" width="8" height="8" rx="1" fill="#09090b" />

                    {/* Top-right marker */}
                    <rect x="64" y="10" width="26" height="26" rx="4" fill="#09090b" />
                    <rect x="69" y="15" width="16" height="16" rx="2" fill="#ffffff" />
                    <rect x="73" y="19" width="8" height="8" rx="1" fill="#09090b" />

                    {/* Bottom-left marker */}
                    <rect x="10" y="64" width="26" height="26" rx="4" fill="#09090b" />
                    <rect x="15" y="69" width="16" height="16" rx="2" fill="#ffffff" />
                    <rect x="19" y="73" width="8" height="8" rx="1" fill="#09090b" />

                    {/* Data payload mock grid */}
                    <rect x="42" y="12" width="6" height="6" fill="#09090b" />
                    <rect x="52" y="12" width="6" height="6" fill="#09090b" />
                    <rect x="42" y="24" width="6" height="12" fill="#09090b" />
                    <rect x="52" y="30" width="6" height="6" fill="#09090b" />
                    <rect x="12" y="44" width="12" height="6" fill="#09090b" />
                    <rect x="30" y="44" width="18" height="6" fill="#09090b" />
                    <rect x="54" y="44" width="12" height="6" fill="#09090b" />
                    <rect x="72" y="44" width="16" height="6" fill="#09090b" />
                    <rect x="12" y="54" width="6" height="6" fill="#09090b" />
                    <rect x="24" y="54" width="12" height="6" fill="#09090b" />
                    <rect x="42" y="54" width="16" height="6" fill="#09090b" />
                    <rect x="64" y="54" width="6" height="6" fill="#09090b" />
                    <rect x="76" y="54" width="12" height="6" fill="#09090b" />
                    <rect x="44" y="66" width="6" height="18" fill="#09090b" />
                    <rect x="56" y="66" width="12" height="6" fill="#09090b" />
                    <rect x="56" y="78" width="6" height="12" fill="#09090b" />
                    <rect x="68" y="72" width="18" height="6" fill="#09090b" />
                    <rect x="74" y="84" width="12" height="6" fill="#09090b" />
                  </svg>
                  <div className="text-[10px] font-black text-zinc-900 mt-1 uppercase tracking-wider">
                    QRIS • {tutorName}
                  </div>
                </div>
                <p className="text-[10px] text-zinc-500 max-w-xs">
                  Scan melalui BCA Mobile, Livin, GoPay, OVO, ShopeePay, atau aplikasi bank apa pun.
                </p>
              </div>
            )}
          </div>

          {/* Quick Confirmation via WhatsApp */}
          <a
            href={whatsAppUrl(tutorPhone, waConfirmMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-2.5 px-3 rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 text-xs active:scale-98"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Kirim Bukti Transfer ke {tutorName}</span>
          </a>
        </div>
      )}
    </div>
  );
}
