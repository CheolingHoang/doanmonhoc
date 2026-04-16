"use client";

import { useState, useEffect } from "react";
import { collection, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Plus, Search, Edit, Trash2, Eye } from "lucide-react";
import Link from "next/link";

export default function QuotesListPage() {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Lấy dữ liệu thời gian thực từ Firestore (An toàn, không lo lỗi Index)
  useEffect(() => {
    // Không dùng orderBy trong query nữa để tránh lỗi Firebase
    const unsubscribe = onSnapshot(
      collection(db, "quotes"), 
      (snapshot) => {
        const data = snapshot.docs.map(doc => {
          const docData = doc.data();
          
          // XỬ LÝ TƯƠNG THÍCH MỌI CẤU TRÚC DỮ LIỆU
          const projectName = docData.projectName || docData.quoteInfo?.projectName || "Báo giá không tên";
          const createdAt = docData.createdAt || docData.quoteInfo?.date || new Date().toISOString();
          const totalMoney = docData.totalAfterTax || docData.totals?.totalAfterTax || 0;
          const status = docData.status || "Đã lưu";

          return {
            id: doc.id,
            ...docData,
            projectName,
            createdAt,
            totalMoney,
            status
          };
        });

        // Tự động sắp xếp mới nhất lên đầu bằng Javascript
        data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        setQuotes(data);
        setLoading(false);
      },
      (error) => {
        console.error("Lỗi khi tải dữ liệu:", error);
        alert("Có lỗi khi tải danh sách: " + error.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleDelete = async (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa báo giá này không?")) {
      try {
        await deleteDoc(doc(db, "quotes", id));
      } catch (error) {
        alert("Lỗi khi xóa. Hãy kiểm tra quyền Rules của Firebase.");
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
  };

  // Lọc an toàn chống lỗi null/undefined
  const filteredQuotes = quotes.filter(q => 
    (q.projectName || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 bg-[#050505] min-h-screen text-white">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Danh sách báo giá</h1>
          <p className="text-zinc-400 mt-1">Quản lý các báo giá dự án xây dựng Cheoling</p>
        </div>
        <Link href="/dashboard/quotes/create" className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/20 w-full md:w-auto justify-center">
          <Plus size={20} /> Tạo báo giá mới
        </Link>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
        <input 
          type="text"
          placeholder="Tìm tên dự án..."
          className="w-full bg-zinc-900 border border-white/10 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-indigo-500 transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-zinc-900/50 border border-white/10 rounded-2xl overflow-x-auto">
        <table className="w-full text-left min-w-[700px]">
          <thead>
            <tr className="bg-white/5 border-b border-white/10 text-zinc-400 text-sm uppercase tracking-wider">
              <th className="px-6 py-4">Tên Dự án / Ngày tạo</th>
              <th className="px-6 py-4">Tổng tiền (Sau thuế)</th>
              <th className="px-6 py-4">Trạng thái</th>
              <th className="px-6 py-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={4} className="p-10 text-center text-zinc-500 font-medium animate-pulse">Đang đồng bộ dữ liệu từ Firebase...</td></tr>
            ) : filteredQuotes.length === 0 ? (
              <tr><td colSpan={4} className="p-10 text-center text-zinc-500">Chưa có báo giá nào được lưu.</td></tr>
            ) : filteredQuotes.map((quote) => (
              <tr key={quote.id} className="hover:bg-white/5 transition-colors group">
                <td className="px-6 py-4">
                  <div className="font-bold text-lg text-white">{quote.projectName}</div>
                  <div className="text-sm text-zinc-500">
                    {new Date(quote.createdAt).toLocaleDateString("vi-VN", {
                      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
                    })}
                  </div>
                </td>
                <td className="px-6 py-4 font-mono text-emerald-400 font-bold text-lg">
                  {formatCurrency(quote.totalMoney)}
                </td>
                <td className="px-6 py-4">
                  <span className="bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full text-xs font-bold border border-blue-500/20">
                    {quote.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <Link href={`/dashboard/quotes/${quote.id}`} title="Xem báo giá" className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-zinc-300 transition-all">
                      <Eye size={18} />
                    </Link>
                    <Link href={`/dashboard/quotes/${quote.id}/edit`} title="Sửa báo giá" className="p-2 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-lg text-indigo-400 transition-all">
                      <Edit size={18} />
                    </Link>
                    <button onClick={() => handleDelete(quote.id)} title="Xóa" className="p-2 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-red-400 transition-all">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}