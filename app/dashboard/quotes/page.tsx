"use client";

import { useState, useEffect } from "react";
import { collection, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Plus, Search, Edit, Trash2, Eye, FileText, Check, X, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function QuotesListPage() {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean, id: string} | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "quotes"), 
      (snapshot) => {
        const data = snapshot.docs.map(doc => {
          const docData = doc.data();
          const projectName = docData.projectName || docData.quoteInfo?.projectName || "Báo giá không tên";
          const createdAt = docData.createdAt || docData.quoteInfo?.date || new Date().toISOString();
          const totalMoney = docData.totalAfterTax || docData.totals?.totalAfterTax || 0;
          const status = docData.status || "DRAFT";

          return { id: doc.id, ...docData, projectName, createdAt, totalMoney, status };
        });

        data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setQuotes(data);
        setLoading(false);
      },
      (error) => {
        console.error("Lỗi khi tải dữ liệu:", error);
        showToast("Có lỗi khi tải danh sách: " + error.message, "error");
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const triggerDelete = (id: string) => {
    setConfirmDialog({ isOpen: true, id });
  };

  const executeDelete = async () => {
    if (!confirmDialog) return;
    const { id } = confirmDialog;
    setConfirmDialog(null); 

    try {
      await deleteDoc(doc(db, "quotes", id));
      showToast("Đã xóa báo giá thành công!");
    } catch (error) {
      showToast("Lỗi khi xóa. Hãy kiểm tra quyền Rules của Firebase.", "error");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    let bgClass = "bg-gray-100 text-gray-700 border-gray-200";
    let label = status;

    if (status === "PENDING_APPROVAL" || status === "PENDING") {
      bgClass = "bg-yellow-50 text-yellow-700 border-yellow-200";
      label = "Đang chờ duyệt";
    } else if (status === "APPROVED") {
      bgClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
      label = "Đã duyệt";
    } else if (status === "REJECTED") {
      bgClass = "bg-red-50 text-red-700 border-red-200";
      label = "Bị từ chối";
    } else if (status === "DRAFT") {
      bgClass = "bg-gray-100 text-gray-700 border-gray-200";
      label = "Bản nháp";
    }

    return (
      <span className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wider border inline-block ${bgClass}`}>
        {label}
      </span>
    );
  };

  const filteredQuotes = quotes.filter(q => 
    (q.projectName || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 font-sans text-gray-900 selection:bg-orange-100 selection:text-orange-900 relative">
      
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-in slide-in-from-top-5 fade-in duration-300">
          <div className="bg-white px-5 py-3.5 rounded-xl shadow-lg border border-gray-100 flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
               {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
            </div>
            <p className="text-gray-900 font-medium text-sm">{toast.message}</p>
          </div>
        </div>
      )}

      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setConfirmDialog(null)}></div>
          <div className="relative bg-white rounded-2xl w-full max-w-sm shadow-xl overflow-hidden animate-in zoom-in-95 border border-gray-100 p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 shadow-sm border border-red-100">
              <AlertCircle size={32} />
            </div>
            <h3 className="font-bold text-xl tracking-tight mb-2 text-gray-900">Xác nhận xóa</h3>
            <p className="text-gray-500 text-sm font-medium mb-6">
              Bạn có chắc chắn muốn xóa báo giá này không? Hành động này không thể hoàn tác.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDialog(null)} className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors">Hủy bỏ</button>
              <button onClick={executeDelete} className="flex-1 px-4 py-3 text-white font-semibold bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm">Xóa ngay</button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-[1100px] mx-auto space-y-6 relative z-10">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight leading-none">Báo giá</h1>
            <p className="text-gray-500 mt-1.5 font-medium text-sm">Quản lý các báo giá dự án xây dựng.</p>
          </div>
          
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-[280px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4.5 h-4.5" />
              <input 
                type="text" placeholder="Tìm tên dự án..."
                className="w-full bg-white rounded-lg py-2.5 pl-10 pr-4 outline-none border border-gray-200 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 placeholder:text-gray-400 transition-all font-medium shadow-sm"
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <Link 
              href="/dashboard/quotes/create" 
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-lg font-medium tracking-tight transition-transform active:scale-95 text-sm shadow-sm shadow-orange-500/20"
            >
              <Plus size={18} strokeWidth={2.5} /> Tạo báo giá
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto hide-scrollbar">
            <table className="w-full text-left min-w-[800px] border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Dự án</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tổng tiền (Sau thuế)</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-5 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {loading ? (
                  <tr><td colSpan={4} className="p-10 text-center text-gray-500 font-medium text-sm">Đang đồng bộ dữ liệu...</td></tr>
                ) : filteredQuotes.length === 0 ? (
                  <tr><td colSpan={4} className="p-10 text-center text-gray-500 font-medium text-sm">Chưa có báo giá nào phù hợp.</td></tr>
                ) : filteredQuotes.map((quote) => (
                  <tr key={quote.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-11 h-11 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 shrink-0 border border-gray-100 group-hover:bg-orange-500 group-hover:text-white group-hover:border-orange-100 transition-colors">
                          <FileText className="w-5 h-5 stroke-[2]" />
                        </div>
                        <div className="flex flex-col">
                          <div className="font-semibold text-sm text-gray-900 tracking-tight line-clamp-1">{quote.projectName}</div>
                          <div className="text-xs text-gray-500 mt-1 font-medium">
                            {new Date(quote.createdAt).toLocaleDateString("vi-VN")}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-900 font-bold font-mono text-sm">{formatCurrency(quote.totalMoney)}</td>
                    <td className="px-5 py-4">
                      {getStatusBadge(quote.status)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2.5">
                        <Link href={`/dashboard/quotes/${quote.id}`} className="w-9 h-9 rounded-full bg-white border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors active:scale-95 shadow-sm"><Eye size={16} strokeWidth={2} /></Link>
                        {quote.status === "PENDING_APPROVAL" ? (
                          <button 
                            onClick={() => showToast("Báo giá đang chờ duyệt, không thể chỉnh sửa!", "error")} 
                            className="w-9 h-9 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-300 cursor-not-allowed"
                          >
                            <Edit size={16} strokeWidth={2} />
                          </button>
                        ) : (
                          <Link href={`/dashboard/quotes/${quote.id}/edit`} className="w-9 h-9 rounded-full bg-white border border-gray-200 hover:bg-gray-50 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors active:scale-95 shadow-sm">
                            <Edit size={16} strokeWidth={2} />
                          </Link>
                        )}                        
                        <button onClick={() => triggerDelete(quote.id)} className="w-9 h-9 rounded-full bg-white border border-gray-200 hover:bg-red-50 hover:border-red-100 flex items-center justify-center text-gray-500 hover:text-red-600 transition-colors active:scale-95 shadow-sm"><Trash2 size={16} strokeWidth={2} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}