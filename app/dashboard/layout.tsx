"use client";

import React from "react";
import Sidebar from "@/components/layout/Sidebar";
import { Home, FolderOpen, Plus, Bell, User } from "lucide-react";
import Link from "next/link"; 
import { usePathname } from "next/navigation"; 

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    // THÊM: print:block print:h-auto print:overflow-visible để mở khóa giới hạn 1 trang
<div className="relative flex min-h-screen bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)] font-sans print:block print:h-auto print:overflow-visible print:bg-white print:bg-none">      
      <div className="fixed top-0 right-0 w-[30rem] h-[30rem] bg-amber-500/20 rounded-full blur-[100px] pointer-events-none z-0 print:hidden"></div>
      <div className="fixed bottom-0 left-0 w-[40rem] h-[40rem] bg-teal-600/20 rounded-full blur-[140px] pointer-events-none z-0 print:hidden"></div>

      <div className="hidden md:block relative z-20 print:hidden">
        <Sidebar />
      </div>

      {/* THÊM: print:block print:h-auto print:overflow-visible */}
      <main className="flex-1 h-screen overflow-y-auto pb-28 md:pb-0 w-full print:block print:h-auto print:overflow-visible print:pb-0">
        {children}
      </main>

      {/* THÊM: print:hidden để ẩn thanh nav dưới cùng khi in */}
      <div className="md:hidden fixed bottom-4 left-4 right-4 z-50 bg-white/70 backdrop-blur-[32px] border border-white/90 px-6 py-3 rounded-[2rem] shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] flex justify-between items-center print:hidden">
        <Link href="/dashboard" className={`flex flex-col items-center gap-1 transition-colors ${pathname === '/dashboard' ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}>
          <Home className={`w-6 h-6 ${pathname === '/dashboard' ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] font-bold">Tổng quan</span>
        </Link>
        <Link href="/dashboard/projects" className={`flex flex-col items-center gap-1 transition-colors ${pathname?.includes('/projects') ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}>
          <FolderOpen className={`w-6 h-6 ${pathname?.includes('/projects') ? 'stroke-[2.5]' : ''}`} />
          <span className="text-[10px] font-semibold">Dự án</span>
        </Link>
        <div className="relative -top-6">
          <button className="w-14 h-14 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-xl shadow-slate-900/30 border-4 border-white/60 active:scale-95 transition-transform">
            <Plus className="w-8 h-8 stroke-[2.5]" />
          </button>
        </div>
        <Link href="/dashboard/notifications" className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-colors">
          <Bell className="w-6 h-6" />
          <span className="text-[10px] font-semibold">Thông báo</span>
        </Link>
        <Link href="/dashboard/profile" className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-colors">
          <div className="w-6 h-6 rounded-full bg-teal-700 text-white flex items-center justify-center text-xs font-bold border border-white/50">
            K
          </div>
          <span className="text-[10px] font-semibold">Hồ sơ</span>
        </Link>
      </div>

    </div>
  );
} 