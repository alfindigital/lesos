import { whatsAppUrl, formatDateIndo, formatRupiah } from "./utils";

export interface SessionReportData {
  parentPhone: string;
  studentName: string;
  date: string;
  topics: string;
  understandingLevel: "excellent" | "good" | "needs_practice";
  notes?: string | null;
  reportUrl: string;
  tutorName: string;
}

export interface InvoiceData {
  parentPhone: string;
  studentName: string;
  amount: number;
  sessionsCount: number;
  bankInfo?: string | null;
  tutorName: string;
}

export function generateSessionReportWhatsAppLink(data: SessionReportData): string {
  const formattedDate = formatDateIndo(data.date);

  const levelText =
    data.understandingLevel === "excellent"
      ? "🌟 Sangat Baik & Cepat Paham"
      : data.understandingLevel === "good"
      ? "✅ Baik & Lancar"
      : "💡 Perlu Latihan Tambahan";

  const message = [
    `*LAPORAN SESI LES PRIVAT* 📚`,
    `Halo Ayah/Bunda ${data.studentName}, berikut rekap sesi belajar hari ini:`,
    ``,
    `📅 *Hari/Tgl:* ${formattedDate}`,
    `👤 *Siswa:* ${data.studentName}`,
    `📖 *Materi:* ${data.topics}`,
    `🎯 *Pemahaman:* ${levelText}`,
    data.notes ? `📝 *Catatan:* ${data.notes}` : "",
    ``,
    `📸 *Foto Kegiatan & e-Raport Lengkap:*`,
    `${data.reportUrl}`,
    ``,
    `Terima kasih atas kepercayaannya! 🙏`,
    `Salam, *${data.tutorName}*`,
  ]
    .filter(Boolean)
    .join("\n");

  return whatsAppUrl(data.parentPhone, message);
}

export function generateInvoiceWhatsAppLink(data: InvoiceData): string {
  const formattedAmount = formatRupiah(data.amount);

  const message = [
    `*PENGINGAT PEMBAYARAN LES PRIVAT* 💳`,
    `Halo Ayah/Bunda ${data.studentName}, semoga senantiasa sehat.`,
    ``,
    `Menginfokan bahwa kuota sesi les ananda *${data.studentName}* telah habis/mendekati habis.`,
    `Untuk melanjutkan sesi belajar berikutnya, berikut rincian tagihan perpanjangan paket:`,
    ``,
    `📦 *Paket:* ${data.sessionsCount} Pertemuan`,
    `💰 *Total Tagihan:* ${formattedAmount}`,
    data.bankInfo ? `\n🏦 *Pembayaran dapat ditransfer ke:*\n${data.bankInfo}` : "",
    ``,
    `Mohon konfirmasi bukti transfer jika sudah melakukan pembayaran ya Ayah/Bunda. Terima kasih banyak atas kerjasamanya! 🙏`,
    ``,
    `Salam hangat,`,
    `*${data.tutorName}*`,
  ]
    .filter(Boolean)
    .join("\n");

  return whatsAppUrl(data.parentPhone, message);
}
