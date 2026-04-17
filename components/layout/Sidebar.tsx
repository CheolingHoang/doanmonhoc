"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Briefcase, 
  FileText, 
  Database, 
  Settings, 
  LogOut,
  ChevronRight
} from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/config";

const menuItems = [
  { name: "Tổng quan", href: "/dashboard", icon: LayoutDashboard },
  { name: "Dự án", href: "/dashboard/projects", icon: Briefcase },
  { name: "Báo giá", href: "/dashboard/quotes", icon: FileText },
  { name: "Vật tư & Định mức", href: "/dashboard/resources", icon: Database },
  { name: "Cài đặt hệ thống", href: "/dashboard/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    // Biến Sidebar thành tấm kính mờ: bg-white/40 và backdrop-blur
    <aside className="w-[280px] bg-white/40 backdrop-blur-[32px] border-r border-white/60 flex flex-col h-screen sticky top-0 print:hidden shadow-[4px_0_24px_-10px_rgba(0,0,0,0.05)]">
      
      {/* Phần Logo */}
      <div className="p-8 pb-4">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center shadow-lg shadow-slate-900/20">
            <span className="text-white font-bold text-2xl">C</span>
          </div>
          <span className="text-slate-900 font-extrabold tracking-widest text-lg">CHEOLING</span>
        </div>
      </div>

      {/* Menu Navigation */}
      <nav className="flex-1 px-5 space-y-2 mt-6">
        {menuItems.map((item) => {
          const isActive = pathname === item.href || (pathname.startsWith(item.href) && item.href !== "/dashboard");
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
                isActive 
                  // Trạng thái Active: Nền kính đục hơn, chữ Xanh Mòng Két đậm, có viền sáng
                  ? "bg-white/80 text-teal-800 shadow-sm border border-white/90 font-bold" 
                  // Trạng thái Inactive: Chữ Xám, khi hover thì nền kính mờ hiện lên
                  : "text-slate-500 font-semibold hover:bg-white/50 hover:text-slate-900 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'stroke-[2.5]' : ''}`} />
                <span className="text-sm">{item.name}</span>
              </div>
              {isActive && <ChevronRight className="w-4 h-4 stroke-[3]" />}
            </Link>
          );
        })}
      </nav>

      {/* Nút Đăng Xuất */}
      <div className="p-5 border-t border-white/50 bg-white/10">
        <button 
          onClick={() => signOut(auth)}
          className="w-full flex items-center gap-3 px-4 py-3.5 text-slate-500 hover:text-rose-700 hover:bg-white/60 border border-transparent hover:border-white/80 hover:shadow-sm rounded-2xl transition-all font-semibold group"
        >
          <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm">Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}