import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { DEMO_MODE } from "@/lib/utils";

export const metadata: Metadata = {
  title: "TutorMate — Solo Tutor OS",
  description: "Asisten operasional cerdas guru les privat mandiri di Indonesia",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full bg-zinc-50/50">
      <body className="min-h-full flex flex-col text-zinc-950 pb-20 md:pb-8">
        {DEMO_MODE && (
          <div className="bg-amber-100 text-amber-900 text-xs text-center px-4 py-2 border-b border-amber-200">
            <strong>Mode demo.</strong> Semua data di sini contoh dan bisa dilihat pengunjung lain. Jangan isi data murid asli.
          </div>
        )}
        <Navbar />
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 md:py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
