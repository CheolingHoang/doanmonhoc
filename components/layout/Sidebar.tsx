"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, Briefcase, FileText, Wallet, 
  Settings, LogOut, Users, Bell, Building2
} from "lucide-react";
import { auth, db } from "@/lib/firebase/config";
import { signOut } from "firebase/auth";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { usePermissions } from "@/hooks/usePermissions";

const MENU_CONFIG = [
  { id: "/dashboard", name: "Tổng quan", icon: LayoutDashboard },
  { id: "/dashboard/customers", name: "Khách hàng", icon: Users },
  { id: "/dashboard/projects", name: "Dự án", icon: Briefcase },
  { id: "/dashboard/quotes", name: "Báo giá", icon: FileText },
  { id: "/dashboard/accounting", name: "Kế toán", icon: Wallet },
  { id: "/dashboard/notifications", name: "Thông báo", icon: Bell },
  { id: "/dashboard/settings", name: "Cài đặt", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  
  const { userRole, allowedPages, isLoading } = usePermissions();
  const [pendingCount, setPendingCount] = useState(0);

  const isAdmin = userRole?.toUpperCase() === "ADMIN";
  const isAdminOrDirector = isAdmin || userRole?.toUpperCase() === "DIRECTOR";

  useEffect(() => {
    if (!isAdminOrDirector) return;
    
    const q = query(collection(db, "approvals"), where("status", "==", "PENDING"));
    const unsubscribe = onSnapshot(q, (snap) => {
      setPendingCount(snap.size);
    });

    return () => unsubscribe();
  }, [isAdminOrDirector]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      document.cookie = "session=; path=/; max-age=0";
      router.push("/login");
    } catch (error) {
      console.error("Lỗi khi đăng xuất:", error);
    }
  };

  return (
    <aside className="hidden md:flex flex-none w-[260px] bg-white border-r border-gray-100 flex-col h-screen sticky top-0 z-50">
      
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 bg-gradient-to-tr from-orange-600 to-orange-400 rounded-xl flex items-center justify-center shadow-sm shadow-orange-500/20">
            <Building2 className="text-white w-5 h-5 stroke-[1.5]" />
          </div>
          <div className="flex flex-col">
            <span className="text-gray-900 font-bold tracking-tight text-lg leading-none">
              Tecton
            </span>
            <span className="text-gray-400 font-medium text-[11px] uppercase tracking-wider mt-1">
              System
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-1.5 mt-4 overflow-y-auto hide-scrollbar">
        {!isLoading && MENU_CONFIG.map((item) => {
          const isAllowed = isAdmin || allowedPages.includes(item.id) || (item.id === "/dashboard/notifications" && isAdminOrDirector);
          const isActive = pathname === item.id || (pathname.startsWith(item.id) && item.id !== "/dashboard");

          if (!isAllowed) return null;

          return (
            <Link key={item.id} href={item.id}
              className={`flex items-center gap-3.5 px-3.5 py-3 rounded-xl transition-all duration-200 group ${
                isActive 
                  ? "bg-orange-50/80 text-orange-600 font-semibold" 
                  : "text-gray-600 font-medium hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <item.icon 
                size={18} 
                strokeWidth={isActive ? 2.5 : 2} 
                className={isActive ? "text-orange-600" : "text-gray-400 group-hover:text-gray-600 transition-colors"} 
              />
              <span className="text-sm tracking-tight">{item.name}</span>

              {item.id === "/dashboard/notifications" && pendingCount > 0 && (
                <span className={`ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full transition-all ${
                  isActive 
                    ? "bg-orange-600 text-white shadow-sm" 
                    : "bg-orange-100 text-orange-700 group-hover:bg-orange-600 group-hover:text-white"
                }`}>
                  {pendingCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mt-auto">
        <button 
          onClick={handleLogout} 
          className="w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all font-medium group"
        >
          <LogOut size={18} strokeWidth={2} className="text-gray-400 group-hover:text-red-600 transition-colors" />
          <span className="text-sm tracking-tight">Đăng xuất</span>
        </button>
      </div>
      
    </aside>
  );
}