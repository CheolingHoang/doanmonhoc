"use client";

import { useState, useEffect } from "react";
import { 
  Bell, CheckCircle2, XCircle, Clock, 
  FileText, Briefcase, UserCog, ArrowRight, Loader2, Check, X
} from "lucide-react";
import Link from "next/link";
import { collection, onSnapshot, query, orderBy, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { usePermissions } from "@/hooks/usePermissions";

const formatTime = (timestamp: any) => {
  if (!timestamp) return "Vừa xong";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return "Vừa xong";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} phút trước`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} giờ trước`;
  if (diffInSeconds < 172800) return "Hôm qua";
  return date.toLocaleDateString("vi-VN");
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "PENDING">("PENDING");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean, id: string, status: "APPROVED" | "REJECTED"} | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const { userRole, isLoading: roleLoading } = usePermissions();
  const isAdminOrDirector = userRole === "ADMIN" || userRole === "DIRECTOR";

  useEffect(() => {
    const q = query(collection(db, "approvals"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(data);
      setLoading(false);
    }, (error) => {
      console.error("Lỗi tải thông báo:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const openConfirmDialog = (id: string, status: "APPROVED" | "REJECTED") => {
    setConfirmDialog({ isOpen: true, id, status });
  };

  const executeAction = async () => {
    if (!confirmDialog) return;
    const { id, status } = confirmDialog;
    
    setConfirmDialog(null); 
    setActionLoading(id); 

    try {
      const notif = notifications.find(n => n.id === id);

      await updateDoc(doc(db, "approvals", id), {
        status,
        processedAt: serverTimestamp(),
        processedBy: userRole 
      });

      if (notif && notif.referenceId && notif.type === "QUOTE_APPROVAL") {
        await updateDoc(doc(db, "quotes", notif.referenceId), {
          status: status
        });
      }

      showToast(`Đã ${status === "APPROVED" ? "phê duyệt" : "từ chối"} thành công!`);
    } catch (error) {
      showToast("Có lỗi xảy ra khi xử lý!", "error");
      console.error(error);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredNotifs = notifications.filter(n => filter === "ALL" || n.status === filter);

  if (roleLoading || loading) return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <Loader2 className="animate-spin text-orange-500 w-8 h-8" />
    </div>
  );

  if (!isAdminOrDirector) return (
    <div className="flex h-screen items-center justify-center bg-gray-50 p-6">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 max-w-md text-center">
        <UserCog className="w-12 h-12 text-orange-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-900 mb-2">Hạn chế truy cập</h2>
        <p className="text-gray-500 text-sm">Chỉ có Giám đốc và Admin mới có quyền xem và xử lý các phê duyệt hệ thống.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-28 md:pb-12 font-sans text-gray-900 relative">
      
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
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border ${confirmDialog.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
              {confirmDialog.status === 'APPROVED' ? <CheckCircle2 size={32} /> : <XCircle size={32} />}
            </div>
            <h3 className="font-bold text-xl tracking-tight mb-2 text-gray-900">Xác nhận hành động</h3>
            <p className="text-gray-500 text-sm font-medium mb-6">
              Bạn có chắc chắn muốn <strong className={confirmDialog.status === 'APPROVED' ? 'text-emerald-600' : 'text-red-600'}>{confirmDialog.status === 'APPROVED' ? 'PHÊ DUYỆT' : 'TỪ CHỐI'}</strong> yêu cầu này không?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDialog(null)} className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors">Hủy bỏ</button>
              <button onClick={executeAction} className={`flex-1 px-4 py-3 text-white font-semibold rounded-xl transition-colors shadow-sm ${confirmDialog.status === 'APPROVED' ? 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/20' : 'bg-red-600 hover:bg-red-700'}`}>Xác nhận</button>
            </div>
          </div>
        </div>
      )}

      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-200 px-6 py-5 md:px-8 flex items-center justify-between transition-all shadow-sm">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight leading-none">
            Trung tâm Phê duyệt
          </h1>
          <p className="text-gray-500 text-sm font-medium mt-1.5 tracking-wide">
            Quản lý các yêu cầu cần Giám đốc / Admin xử lý.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 md:px-8 pt-8 space-y-6">
        
        <div className="flex bg-gray-100/50 p-1 rounded-xl border border-gray-200/50 w-fit">
          <button 
            onClick={() => setFilter("PENDING")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${filter === 'PENDING' ? 'bg-white text-orange-600 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/50'}`}
          >
            Cần xử lý <span className="bg-orange-100 text-orange-600 py-0.5 px-2 rounded-md text-xs font-bold">{notifications.filter(n => n.status === 'PENDING').length}</span>
          </button>
          <button 
            onClick={() => setFilter("ALL")}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${filter === 'ALL' ? 'bg-white text-orange-600 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/50'}`}
          >
            Lịch sử duyệt
          </button>
        </div>

        <div className="space-y-4">
          {filteredNotifs.length === 0 ? (
            <div className="p-16 text-center flex flex-col items-center bg-white rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 border border-emerald-100">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Đã xử lý xong mọi thứ!</h3>
              <p className="text-gray-500 font-medium text-sm max-w-xs">Tuyệt vời! Hiện tại không có yêu cầu nào đang chờ bạn phê duyệt.</p>
            </div>
          ) : (
            filteredNotifs.map((notif) => (
              <div key={notif.id} className="bg-white border border-gray-100 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-4 relative overflow-hidden shadow-sm hover:shadow-md transition-shadow group">
                
                <div className="flex-shrink-0">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center border
                    ${notif.type === 'QUOTE_CLIENT_EDIT' ? 'bg-orange-50 text-orange-500 border-orange-100' : 
                      notif.type === 'PROJECT_APPROVAL' ? 'bg-blue-50 text-blue-500 border-blue-100' : 'bg-gray-50 text-gray-500 border-gray-200'}`}
                  >
                    {notif.type === 'QUOTE_CLIENT_EDIT' ? <FileText size={22} strokeWidth={2.5} /> : 
                     notif.type === 'PROJECT_APPROVAL' ? <Briefcase size={22} strokeWidth={2.5} /> : <Bell size={22} strokeWidth={2.5} />}
                  </div>
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                    <h3 className="text-base font-bold text-gray-900 tracking-tight">{notif.title}</h3>
                    <span className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wider border
                      ${notif.status === 'PENDING' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                        notif.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'}
                    `}>
                      {notif.status === 'PENDING' ? 'Chờ duyệt' : notif.status === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
                    </span>
                  </div>
                  <p className="text-gray-600 text-sm font-medium leading-relaxed mb-3 pr-4">{notif.message}</p>
                  
                  <div className="flex items-center gap-4 text-xs font-semibold text-gray-400">
                    <span className="flex items-center gap-1.5"><UserCog size={14} /> {notif.senderName || "Hệ thống"}</span>
                    <span className="flex items-center gap-1.5"><Clock size={14} /> {formatTime(notif.createdAt)}</span>
                  </div>
                </div>

                <div className="flex flex-row md:flex-col items-center gap-2.5 mt-4 md:mt-0 pt-4 md:pt-0 border-t border-gray-100 md:border-none w-full md:w-auto">
                  {notif.status === 'PENDING' ? (
                    <>
                      <button 
                        onClick={() => openConfirmDialog(notif.id, "APPROVED")}
                        disabled={actionLoading === notif.id}
                        className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-orange-500 text-white px-5 py-2.5 rounded-lg font-semibold text-sm hover:bg-orange-600 transition-all shadow-sm shadow-orange-500/20 disabled:opacity-50"
                      >
                        {actionLoading === notif.id ? <Loader2 size={16} className="animate-spin"/> : <Check size={16} strokeWidth={3}/>} Duyệt
                      </button>
                      <div className="flex w-full md:w-auto gap-2.5">
                        <button 
                          onClick={() => openConfirmDialog(notif.id, "REJECTED")}
                          disabled={actionLoading === notif.id}
                          className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white text-red-600 border border-gray-200 px-4 py-2.5 rounded-lg font-semibold text-sm hover:bg-red-50 hover:border-red-100 transition-all shadow-sm"
                        >
                          Từ chối
                        </button>
                        <Link href={`/dashboard/quotes/${notif.referenceId}`} className="w-10 flex items-center justify-center bg-white border border-gray-200 text-gray-500 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-all shadow-sm">
                          <ArrowRight size={16} />
                        </Link>
                      </div>
                    </>
                  ) : (
                    <Link href={`/dashboard/quotes/${notif.referenceId}`} className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 px-5 py-2.5 rounded-lg font-semibold text-sm hover:bg-gray-50 transition-all shadow-sm">
                      Xem tài liệu gốc <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
                
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}