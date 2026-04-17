"use client";

import { 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Plus,
  Home,
  FolderOpen,
  Bell,
  User,
  Search,
  MoreVertical
} from "lucide-react";

const stats = [
  { label: "Đang chạy", value: "12", icon: TrendingUp, color: "text-teal-700", bg: "bg-teal-600/15" },
  { label: "Chờ duyệt", value: "05", icon: Clock, color: "text-amber-700", bg: "bg-amber-600/15" },
  { label: "Đã chốt", value: "08", icon: CheckCircle2, color: "text-emerald-700", bg: "bg-emerald-600/15" },
  { label: "Từ chối", value: "02", icon: AlertCircle, color: "text-rose-700", bg: "bg-rose-600/15" },
];

export default function DashboardPage() {
  return (
    <div className="relative min-h-screen bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)] bg-fixed overflow-hidden font-sans pb-24 md:pb-8">
      
      {/* Background Blobs (Giữ nguyên hiệu ứng khúc xạ) */}
      <div className="fixed top-0 right-0 w-[30rem] h-[30rem] bg-amber-500/20 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-[40rem] h-[40rem] bg-teal-600/20 rounded-full blur-[120px] pointer-events-none"></div>

      {/* --- STICKY TOP HEADER (Giống YouTube) --- */}
      <div className="sticky top-0 z-40 bg-white/40 backdrop-blur-2xl border-b border-white/50 px-4 py-3 sm:px-8 flex items-center justify-between shadow-sm">
        <div className="flex flex-col">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Xin chào, Kỹ sư!</h1>
          <p className="text-slate-600 text-xs sm:text-sm font-medium">Hôm nay có 3 báo giá cần xử lý</p>
        </div>
        <div className="flex gap-3">
          <button className="p-2.5 rounded-full bg-white/50 hover:bg-white/80 transition-colors border border-white/60 shadow-sm text-slate-700">
            <Search className="w-5 h-5" />
          </button>
          {/* Ẩn nút tạo mới trên mobile, hiển thị trên desktop */}
          <button className="hidden md:flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-2xl font-semibold hover:bg-slate-800 transition-all shadow-lg active:scale-95">
            <Plus className="w-5 h-5" /> Tạo Báo Giá
          </button>
        </div>
      </div>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-8">

        {/* STATS: Nút cuộn ngang (Horizontal Snap Scroll) trên Mobile */}
        <div className="flex overflow-x-auto snap-x hide-scrollbar gap-4 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <div key={i} className="snap-start shrink-0 w-[140px] sm:w-auto bg-white/60 backdrop-blur-[32px] border border-white/90 p-5 rounded-[1.5rem] shadow-lg shadow-black/5 hover:bg-white/80 transition-all duration-300">
              <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center mb-3 shadow-inner`}>
                <stat.icon className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">{stat.value}</h3>
              <p className="text-slate-600 font-semibold text-xs uppercase tracking-wide mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* RECENT PROJECTS: Feed dạng thẻ (Card-based list) */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Dự án gần đây</h2>
            <button className="text-teal-700 font-bold text-sm hover:underline">Xem tất cả</button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4].map((item) => (
              // Thẻ dự án (Mobile Layout)
              <div key={item} className="bg-white/60 backdrop-blur-[32px] border border-white/90 p-5 rounded-[1.5rem] shadow-lg shadow-black/5 flex flex-col gap-3 relative hover:bg-white/70 transition-colors">
                
                {/* Dòng 1: Tiêu đề + Nút More */}
                <div className="flex justify-between items-start pr-6">
                  <h3 className="text-slate-900 font-bold text-base leading-tight">Thi công Biệt thự Phố Q7 - Giai đoạn 1</h3>
                  <button className="absolute top-4 right-4 text-slate-400 hover:text-slate-700">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </div>

                {/* Dòng 2: Thông tin phụ (Khách hàng & Thời gian) */}
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="flex items-center gap-1"><User className="w-3.5 h-3.5"/> Nguyễn Văn An</span>
                  <span>•</span>
                  <span>2 giờ trước</span>
                </div>

                {/* Dòng 3: Trạng thái & Số tiền */}
                <div className="flex items-center justify-between mt-2 pt-3 border-t border-white/40">
                  <span className="px-3 py-1 bg-amber-500/20 text-amber-800 text-xs font-bold rounded-lg border border-amber-500/30">
                    Đang báo giá
                  </span>
                  <span className="text-slate-900 font-mono font-bold text-lg">
                    1.25B đ
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* --- BOTTOM NAVIGATION BAR (Hiển thị trên Mobile, ẩn trên Desktop) --- */}
      {/* Thiết kế giống thanh menu của YouTube (Kính nổi - Floating Glass Bar) */}
      <div className="md:hidden fixed bottom-4 left-4 right-4 z-50 bg-white/70 backdrop-blur-[32px] border border-white/90 px-6 py-3 rounded-[2rem] shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] flex justify-between items-center">
        
        <button className="flex flex-col items-center gap-1 text-slate-900">
          <Home className="w-6 h-6 stroke-[2.5]" />
          <span className="text-[10px] font-bold">Tổng quan</span>
        </button>
        
        <button className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-900 transition-colors">
          <FolderOpen className="w-6 h-6" />
          <span className="text-[10px] font-semibold">Dự án</span>
        </button>

        {/* Nút FAB (Tạo mới) to và nổi bật ở giữa giống nút Shorts/Tạo video của Youtube */}
        <div className="relative -top-6">
          <button className="w-14 h-14 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-xl shadow-slate-900/30 border-4 border-white/60 active:scale-95 transition-transform">
            <Plus className="w-8 h-8 stroke-[2.5]" />
          </button>
        </div>

        <button className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-900 transition-colors">
          <Bell className="w-6 h-6" />
          <span className="text-[10px] font-semibold">Thông báo</span>
        </button>
        
        <button className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-900 transition-colors">
          <div className="w-6 h-6 rounded-full bg-teal-700 text-white flex items-center justify-center text-xs font-bold border border-white/50">
            K
          </div>
          <span className="text-[10px] font-semibold">Hồ sơ</span>
        </button>

      </div>

    </div>
  );
}