import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPhoneForWhatsApp(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.slice(1);
  } else if (!cleaned.startsWith("62")) {
    cleaned = "62" + cleaned;
  }
  return cleaned;
}

export function formatDateIndo(dateStr: string | Date): string {
  const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Mode demo publik (NEXT_PUBLIC_DEMO_MODE=1): link WhatsApp dibuat tanpa nomor tujuan,
 * karena nomor di data contoh bisa saja milik orang asli. Pengguna memilih kontak sendiri.
 */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "1";

export function whatsAppUrl(phone: string, text?: string, demo: boolean = DEMO_MODE): string {
  const parts: string[] = [];
  if (!demo) parts.push(`phone=${formatPhoneForWhatsApp(phone)}`);
  if (text) parts.push(`text=${encodeURIComponent(text)}`);
  return `https://api.whatsapp.com/send${parts.length ? `?${parts.join("&")}` : ""}`;
}
