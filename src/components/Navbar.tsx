"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutGrid, 
  Users, 
  Zap, 
  Wallet, 
  Plus
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const pathname = usePathname();

  // Sembunyikan navbar di halaman publik e-raport ortu (/r/[token])
  if (pathname.startsWith("/r/")) {
    return null;
  }

  const navItems = [
    { href: "/dashboard", label: "Beranda", icon: LayoutGrid },
    { href: "/students", label: "Murid", icon: Users },
    { href: "/session", label: "Catat", icon: Zap, isAction: true },
    { href: "/finances", label: "Tagihan", icon: Wallet },
  ];

  return (
    <>
      {/* Top Header Desktop & Mobile */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-zinc-200/50">
        <div className="max-w-xl md:max-w-2xl lg:max-w-4xl mx-auto px-4 h-13 flex items-center justify-between">
          {/* User Profile / Brand */}
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-zinc-950 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                RM
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-zinc-950 text-xs tracking-tight">
                  Kak Guru
                </span>
                <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-500 bg-zinc-100 border border-zinc-200/60 px-1 py-0.2 rounded font-semibold">
                  Solo OS
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium">Tutor Matematika & Sains</p>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1 bg-zinc-100/80 p-1 rounded-xl border border-zinc-200/50">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
                    isActive
                      ? "bg-white text-zinc-950 shadow-2xs"
                      : "text-zinc-500 hover:text-zinc-950",
                    item.isAction && !isActive && "text-emerald-700"
                  )}
                >
                  <Icon className={cn("w-3.5 h-3.5", item.isAction && "text-emerald-600")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action */}
          <div className="flex items-center gap-2">
            <Link
              href="/session"
              className="inline-flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 active:scale-95 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs transition-all"
            >
              <Zap className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
              <span>Selesai Les</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Native Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-2xl border-t border-zinc-200/60 pb-[max(env(safe-area-inset-bottom),10px)] pt-1.5 px-4 shadow-[0_-4px_16px_rgba(0,0,0,0.03)]">
        <div className="max-w-md mx-auto flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            if (item.isAction) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center -mt-4 active:scale-90 transition-transform"
                >
                  <div className="w-12 h-12 rounded-full bg-zinc-950 text-white flex items-center justify-center shadow-md ring-4 ring-white">
                    <Zap className="w-5 h-5 text-emerald-400 fill-emerald-400" />
                  </div>
                  <span className="text-[10px] font-bold text-zinc-950 mt-0.5">
                    Catat
                  </span>
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl active:scale-95 transition-all",
                  isActive ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-600"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "stroke-[2.5]" : "stroke-[1.8]")} />
                <span className={cn("text-[10px] tracking-tight", isActive ? "font-bold text-zinc-950" : "font-medium")}>
                  {item.label}
                </span>
                {isActive && (
                  <span className="w-1 h-1 rounded-full bg-zinc-950 mt-0.5" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
