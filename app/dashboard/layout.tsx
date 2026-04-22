"use client";

import React from "react";
import Sidebar from "@/components/layout/Sidebar";
import ProtectedRoute from "@/components/ProtectedRoute"; 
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
    <div className="relative min-h-screen bg-gray-50 font-sans text-gray-900 print:bg-white selection:bg-orange-100 selection:text-orange-900"> 
      
      <div className="hidden md:block fixed top-0 left-0 bottom-0 w-[260px] z-50 print:hidden">
        <Sidebar />
      </div>

      <div className="md:pl-[260px] flex flex-col min-h-screen">
        <main className="flex-1 w-full pb-28 md:pb-0 relative">
          <ProtectedRoute>
            {children}
          </ProtectedRoute>
        </main>
      </div>

      <div className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white/90 backdrop-blur-xl border-t border-gray-200 px-6 py-2.5 pb-safe flex justify-between items-center print:hidden shadow-[0_-4px_24px_rgba(0,0,0,0.04)]">
        <Link href="/dashboard" className={`flex flex-col items-center justify-center w-12 h-12 transition-colors ${pathname === '/dashboard' ? 'text-orange-600' : 'text-gray-400 hover:text-gray-900'}`}>
          <Home className={`w-5 h-5 ${pathname === '/dashboard' ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
        </Link>
        
        <Link href="/dashboard/projects" className={`flex flex-col items-center justify-center w-12 h-12 transition-colors ${pathname?.includes('/projects') ? 'text-orange-600' : 'text-gray-400 hover:text-gray-900'}`}>
          <FolderOpen className={`w-5 h-5 ${pathname?.includes('/projects') ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
        </Link>
        
        <div className="relative -top-6">
          <button className="w-14 h-14 bg-orange-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-orange-500/30 border-4 border-gray-50 active:scale-95 transition-transform">
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>
        
        <Link href="/dashboard/notifications" className={`flex flex-col items-center justify-center w-12 h-12 transition-colors ${pathname?.includes('/notifications') ? 'text-orange-600' : 'text-gray-400 hover:text-gray-900'}`}>
          <Bell className={`w-5 h-5 ${pathname?.includes('/notifications') ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
        </Link>
        
        <Link href="/dashboard/profile" className="flex flex-col items-center justify-center w-12 h-12 transition-colors">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[14px] font-medium transition-colors ${pathname?.includes('/profile') ? 'bg-orange-100 text-orange-600 border border-orange-200' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>
            <User size={16} />
          </div>
        </Link>
      </div>

    </div>
  );
}