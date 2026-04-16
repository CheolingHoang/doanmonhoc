"use client";

import { 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Plus
} from "lucide-react";

const stats = [
  { label: "Dự án đang chạy", value: "12", icon: TrendingUp, color: "text-blue-400", bg: "bg-blue-400/10" },
  { label: "Báo giá chờ duyệt", value: "05", icon: Clock, color: "text-yellow-400", bg: "bg-yellow-400/10" },
  { label: "Đã chốt thầu", value: "08", icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-400/10" },
  { label: "Bị từ chối", value: "02", icon: AlertCircle, color: "text-red-400", bg: "bg-red-400/10" },
];

export default function DashboardPage() {
  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Xin chào, Kỹ sư!</h1>
          <p className="text-zinc-500 text-sm mt-1">Hôm nay bạn có 3 báo giá cần xử lý.</p>
        </div>
        <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-indigo-600/20">
          <Plus className="w-5 h-5" />
          Tạo Báo Giá Mới
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white/5 border border-white/5 p-6 rounded-2xl hover:border-white/10 transition-all group">
            <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-zinc-500 text-sm font-medium">{stat.label}</p>
            <h3 className="text-2xl font-bold text-white mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>

      {/* Recent Projects Table */}
      <div className="bg-white/5 border border-white/5 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Dự án gần đây</h2>
          <button className="text-indigo-400 text-sm hover:underline">Xem tất cả</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-zinc-500 text-xs uppercase tracking-wider bg-white/[0.02]">
                <th className="px-6 py-4 font-semibold">Tên Dự Án</th>
                <th className="px-6 py-4 font-semibold">Chủ Đầu Tư</th>
                <th className="px-6 py-4 font-semibold">Trạng Thái</th>
                <th className="px-6 py-4 font-semibold text-right">Giá Trị Dự Kiến</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {[1, 2, 3].map((item) => (
                <tr key={item} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-4">
                    <p className="text-white font-medium group-hover:text-indigo-400 transition-colors">Thi công Biệt thự Phố Q7</p>
                    <span className="text-zinc-600 text-xs">Cập nhật 2 giờ trước</span>
                  </td>
                  <td className="px-6 py-4 text-zinc-400 text-sm">Nguyễn Văn An</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-yellow-400/10 text-yellow-400 text-xs rounded-full border border-yellow-400/20">
                      Đang báo giá
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-white font-mono font-medium">
                    1.250.000.000 đ
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}