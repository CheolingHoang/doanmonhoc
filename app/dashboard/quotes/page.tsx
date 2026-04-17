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

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "quotes"), 
      (snapshot) => {
        const data = snapshot.docs.map(doc => {
          const docData = doc.data();
          const projectName = docData.projectName || docData.quoteInfo?.projectName || "Báo giá không tên";
          const createdAt = docData.createdAt || docData.quoteInfo?.date || new Date().toISOString();
          const totalMoney = docData.totalAfterTax || docData.totals?.totalAfterTax || 0;
          const status = docData.status || "Đã lưu";

          return { id: doc.id, ...docData, projectName, createdAt, totalMoney, status };
        });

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

  const filteredQuotes = quotes.filter(q => 
    (q.projectName || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Danh sách báo giá</h1>
          <p className="text-slate-600 mt-1 font-medium">Quản lý các báo giá dự án xây dựng Cheoling</p>
        </div>
        <Link href="/dashboard/quotes/create" className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-2xl font-bold transition-all shadow-xl shadow-slate-900/20 w-full md:w-auto justify-center hover:-translate-y-0.5 active:scale-95">
          <Plus className="w-5 h-5 stroke-[2.5]" /> Tạo báo giá mới
        </Link>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
        <input 
          type="text" placeholder="Tìm tên dự án..."
          className="w-full bg-white/50 backdrop-blur-md border border-white/70 rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:bg-white/80 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 text-slate-900 placeholder-slate-400 transition-all shadow-sm font-medium"
          value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white/60 backdrop-blur-[32px] border border-white/90 rounded-[2rem] overflow-hidden shadow-xl shadow-black/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[700px] border-collapse">
            <thead>
              <tr className="bg-white/40 border-b border-white/60 text-slate-500 text-xs uppercase tracking-widest">
                <th className="px-6 py-5 font-bold">Tên Dự án / Ngày tạo</th>
                <th className="px-6 py-5 font-bold">Tổng tiền (Sau thuế)</th>
                <th className="px-6 py-5 font-bold">Trạng thái</th>
                <th className="px-6 py-5 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/60">
              {loading ? (
                <tr><td colSpan={4} className="p-12 text-center text-slate-500 font-semibold animate-pulse">Đang đồng bộ dữ liệu...</td></tr>
              ) : filteredQuotes.length === 0 ? (
                <tr><td colSpan={4} className="p-12 text-center text-slate-500 font-medium">Chưa có báo giá nào phù hợp.</td></tr>
              ) : filteredQuotes.map((quote) => (
                <tr key={quote.id} className="hover:bg-white/60 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="font-bold text-lg text-slate-900 group-hover:text-teal-700 transition-colors">{quote.projectName}</div>
                    <div className="text-sm font-medium text-slate-500 mt-1">
                      {new Date(quote.createdAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-mono text-teal-700 font-bold text-lg">{formatCurrency(quote.totalMoney)}</td>
                  <td className="px-6 py-4">
                    <span className="bg-sky-500/15 text-sky-700 px-4 py-1.5 rounded-full text-xs font-bold border border-sky-500/20 shadow-sm inline-block">{quote.status}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2.5">
                      <Link href={`/dashboard/quotes/${quote.id}`} className="p-2.5 bg-white/50 border border-white/60 hover:bg-white/80 hover:border-slate-300 rounded-xl text-slate-600 hover:text-slate-900 transition-all shadow-sm active:scale-95"><Eye size={18} className="stroke-[2.5]" /></Link>
                      <Link href={`/dashboard/quotes/${quote.id}/edit`} className="p-2.5 bg-teal-50 border border-teal-100 hover:bg-teal-100 rounded-xl text-teal-600 hover:text-teal-700 transition-all shadow-sm active:scale-95"><Edit size={18} className="stroke-[2.5]" /></Link>
                      <button onClick={() => handleDelete(quote.id)} className="p-2.5 bg-rose-50 border border-rose-100 hover:bg-rose-100 rounded-xl text-rose-600 hover:text-rose-700 transition-all shadow-sm active:scale-95"><Trash2 size={18} className="stroke-[2.5]" /></button>
                    </div>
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