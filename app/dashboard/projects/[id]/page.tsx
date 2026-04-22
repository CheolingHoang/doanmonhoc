"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { doc, onSnapshot, collection, query, where, getDocs, updateDoc, addDoc, serverTimestamp, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { 
  ChevronLeft, LayoutDashboard, FileText, 
  CalendarDays, Receipt, History, MoreHorizontal, 
  Plus, ChevronRight, User, Image as ImageIcon, X, Link as LinkIcon, Trash2, Check, Camera
} from "lucide-react";
import Link from "next/link";

const TABS = [
  { id: "overview", name: "Tổng quan", icon: LayoutDashboard },
  { id: "quotes", name: "Báo giá", icon: FileText },
  { id: "schedule", name: "Tiến độ", icon: CalendarDays },
  { id: "invoices", name: "Hóa đơn", icon: Receipt },
  { id: "logs", name: "Lịch sử", icon: History },
];

const getMillis = (dateVal: any) => {
  if (!dateVal) return 0;
  if (typeof dateVal.toMillis === 'function') return dateVal.toMillis();
  if (dateVal.seconds) return dateVal.seconds * 1000;
  return new Date(dateVal).getTime() || 0;
};

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<any>(null);
  const [projectQuotes, setProjectQuotes] = useState<any[]>([]);
  const [projectLogs, setProjectLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [unassignedQuotes, setUnassignedQuotes] = useState<any[]>([]);
  const [isLinkQuoteOpen, setIsLinkQuoteOpen] = useState(false);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [dailyLogs, setDailyLogs] = useState<any[]>([]);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logForm, setLogForm] = useState({ dateStr: "", imageUrl: "", note: "" });
  const [selectedDayLogs, setSelectedDayLogs] = useState<any[] | null>(null);

  const [invoices, setInvoices] = useState<any[]>([]);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({ supplier: "", amount: "", dateStr: "", note: "", imageUrl: "" });

  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!projectId) return;
    
    const unsubProject = onSnapshot(doc(db, "projects", projectId), (d) => {
      if (d.exists()) setProject({ id: d.id, ...d.data() }); else router.push("/dashboard/projects");
      setLoading(false);
    });

    const unsubQuotes = onSnapshot(query(collection(db, "quotes"), where("projectId", "==", projectId)), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a: any, b: any) => getMillis(b.createdAt) - getMillis(a.createdAt));
      setProjectQuotes(data);
    });

    const unsubLogs = onSnapshot(query(collection(db, "auditLogs"), where("projectId", "==", projectId)), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a: any, b: any) => getMillis(b.timestamp) - getMillis(a.timestamp));
      setProjectLogs(data);
    });

    const unsubDailyLogs = onSnapshot(query(collection(db, "daily_logs"), where("projectId", "==", projectId)), (snap) => {
      setDailyLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const unsubInvoices = onSnapshot(query(collection(db, "invoices"), where("projectId", "==", projectId)), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a: any, b: any) => new Date(b.dateStr).getTime() - new Date(a.dateStr).getTime());
      setInvoices(data);
    });

    return () => { unsubProject(); unsubQuotes(); unsubLogs(); unsubDailyLogs(); unsubInvoices(); };
  }, [projectId, router]);

  const handleOpenLinkQuote = async () => {
    const snap = await getDocs(collection(db, "quotes"));
    const available = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter((q: any) => !q.projectId);
    available.sort((a: any, b: any) => getMillis(b.createdAt) - getMillis(a.createdAt));
    setUnassignedQuotes(available);
    setIsLinkQuoteOpen(true);
  };

  const handleLinkQuoteToProject = async (quoteId: string) => {
    try {
      await updateDoc(doc(db, "quotes", quoteId), { projectId: projectId });
      showToast("Đã liên kết báo giá vào dự án!");
      setIsLinkQuoteOpen(false);
    } catch (error) { showToast("Lỗi khi liên kết báo giá", "error"); }
  };

  const handleInvoiceImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setInvoiceForm({ ...invoiceForm, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "invoices"), {
        ...invoiceForm, projectId, amount: Number(invoiceForm.amount), createdAt: serverTimestamp()
      });
      showToast("Đã thêm hóa đơn thành công!");
      setIsInvoiceModalOpen(false);
      setInvoiceForm({ supplier: "", amount: "", dateStr: "", note: "", imageUrl: "" });
    } catch (error) { showToast("Lỗi lưu hóa đơn!", "error"); } finally { setIsSubmitting(false); }
  };

  const handleDeleteInvoice = async (id: string) => {
    if(confirm("Bạn có chắc chắn muốn xóa hóa đơn này?")) {
      await deleteDoc(doc(db, "invoices", id));
      showToast("Đã xóa hóa đơn!");
    }
  }

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "daily_logs"), {
        ...logForm, projectId, createdAt: serverTimestamp()
      });
      showToast("Đã thêm nhật ký thành công!");
      setIsLogModalOpen(false);
      setLogForm({ dateStr: "", imageUrl: "", note: "" });
    } catch (error) { showToast("Lỗi lưu nhật ký!", "error"); } finally { setIsSubmitting(false); }
  };

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
  const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  const blanks = Array.from({ length: startOffset });
  const days = Array.from({ length: daysInMonth }).map((_, i) => i + 1);

  const prevMonth = () => setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentYear, currentMonth + 1, 1));

  const getFormattedDate = (d: number) => `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
  if (!project) return null;

  const totalInvoices = invoices.reduce((sum, inv) => sum + inv.amount, 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-24 font-sans text-gray-900 selection:bg-orange-100 selection:text-orange-900 relative">
      
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-in slide-in-from-top-5 fade-in duration-300">
          <div className="bg-white px-5 py-3.5 rounded-xl shadow-lg border border-gray-100 flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
               {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
            </div>
            <p className="text-gray-800 font-medium text-sm">{toast.message}</p>
          </div>
        </div>
      )}

      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-200 px-4 py-3 sm:px-6 shadow-sm">
        <div className="max-w-[1100px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <button onClick={() => router.push("/dashboard/projects")} className="w-10 h-10 rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-600 transition-colors active:scale-95">
              <ChevronLeft size={20} strokeWidth={2.5} />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight leading-tight line-clamp-1">{project.name}</h1>
              <p className="text-gray-500 text-xs font-semibold mt-0.5 tracking-wider uppercase">{project.code}</p>
            </div>
          </div>
          <button className="w-10 h-10 rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-600 transition-colors active:scale-95">
            <MoreHorizontal size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 pt-6 space-y-6">

        <div className="flex overflow-x-auto hide-scrollbar pb-1">
          <div className="flex bg-gray-100/50 p-1 rounded-xl border border-gray-200/50">
            {TABS.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${activeTab === tab.id ? "bg-white text-orange-600 shadow-sm border border-gray-200" : "text-gray-500 hover:text-gray-900 hover:bg-gray-200/50 border border-transparent"}`}>
                <tab.icon size={16} className={activeTab === tab.id ? 'stroke-[2.5]' : 'stroke-[2]'} />
                {tab.name}
              </button>
            ))}
          </div>
        </div>

        <div className="animate-in fade-in duration-300">
          
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 space-y-5">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="text-base font-bold text-gray-900 tracking-tight mb-5">Thông tin hợp đồng</h3>
                  <div className="grid grid-cols-2 gap-y-6">
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Khách hàng</p>
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-orange-50 flex items-center justify-center text-orange-500 border border-orange-100">
                          <User size={16} strokeWidth={2} />
                        </div>
                        <span className="text-gray-900 font-semibold text-sm">{project.clientName || "Chưa cập nhật"}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Giá trị hợp đồng</p>
                      <p className="text-orange-600 font-bold font-mono text-base">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(project.contractValue || 0)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Ngày tạo</p>
                      <p className="text-gray-900 font-medium text-sm">
                        {new Date(getMillis(project.createdAt)).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Trạng thái</p>
                      <span className="inline-flex px-3 py-1.5 bg-gray-50 border border-gray-200 text-gray-700 font-semibold text-xs rounded-md">
                        {project.status === 'DRAFT' ? 'Bản nháp' : project.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "quotes" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h3 className="text-base font-bold text-gray-900 tracking-tight">Danh sách các phiên bản</h3>
                <div className="flex gap-2.5">
                  <button onClick={handleOpenLinkQuote} className="flex items-center gap-1.5 text-gray-700 font-medium text-sm bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2.5 rounded-lg active:scale-95 transition-colors shadow-sm">
                    <LinkIcon size={16} strokeWidth={2} /> Chọn Báo giá có sẵn
                  </button>
                  <Link href={`/dashboard/quotes/create?projectId=${projectId}`} className="flex items-center gap-1.5 text-white font-medium text-sm bg-orange-500 hover:bg-orange-600 px-4 py-2.5 rounded-lg active:scale-95 transition-colors shadow-sm shadow-orange-500/20">
                    <Plus size={16} strokeWidth={2.5} /> Tạo bản mới
                  </Link>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {projectQuotes.length > 0 ? (
                  <div className="divide-y divide-gray-100">
                    {projectQuotes.map((quote, index) => (
                      <div key={quote.id} className="p-4 sm:p-5 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gray-50 rounded-xl flex flex-col items-center justify-center text-gray-500 shrink-0 border border-gray-200">
                            <span className="text-[9px] font-bold uppercase tracking-wider">Ver</span>
                            <span className="text-base font-bold leading-none">{projectQuotes.length - index}</span>
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-gray-900 leading-tight mb-1.5">{quote.quoteInfo?.projectName || "Báo giá"}</h4>
                            <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                              <span>{new Date(getMillis(quote.createdAt)).toLocaleDateString('vi-VN')}</span>
                              <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                              <span className="text-gray-900 font-mono font-bold">
                                 {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(quote.totalAfterTax || quote.totalBeforeTax || 0)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200">{quote.status}</span>
                          <Link href={`/dashboard/quotes/${quote.id}`} className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-orange-500 hover:border-orange-200 transition-colors shadow-sm"><ChevronRight size={18} strokeWidth={2.5} /></Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-12 text-center text-gray-500 font-medium text-sm">Dự án này chưa có báo giá nào.</div>
                )}
              </div>
            </div>
          )}

          {activeTab === "schedule" && (
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-gray-900 tracking-tight">Nhật ký thi công hiện trường</h3>
                <button onClick={() => setIsLogModalOpen(true)} className="flex items-center gap-1.5 text-orange-600 font-semibold text-sm bg-orange-50 hover:bg-orange-100 px-4 py-2.5 rounded-lg active:scale-95 transition-colors border border-orange-100">
                  <ImageIcon size={16} strokeWidth={2.5} /> Thêm nhật ký
                </button>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 overflow-hidden">
                <div className="flex items-center justify-between mb-5 px-2">
                  <h4 className="font-bold text-base text-gray-900 capitalize">Tháng {currentMonth + 1}, {currentYear}</h4>
                  <div className="flex gap-2">
                    <button onClick={prevMonth} className="p-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-full transition-colors"><ChevronLeft size={18}/></button>
                    <button onClick={nextMonth} className="p-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-full transition-colors"><ChevronRight size={18}/></button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-px bg-gray-200 border border-gray-200 rounded-xl overflow-hidden">
                  {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => (
                    <div key={day} className="bg-gray-50 py-2.5 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">{day}</div>
                  ))}
                  {blanks.map((_, i) => <div key={`blank-${i}`} className="bg-gray-50 h-24 p-2"></div>)}
                  {days.map((d) => {
                    const dateStr = getFormattedDate(d);
                    const logsForDay = dailyLogs.filter(log => log.dateStr === dateStr);
                    const hasLogs = logsForDay.length > 0;
                    return (
                      <div key={d} onClick={() => hasLogs ? setSelectedDayLogs(logsForDay) : null} className={`bg-white h-24 p-2.5 relative group transition-colors ${hasLogs ? 'cursor-pointer hover:bg-orange-50' : ''}`}>
                        <span className={`text-sm font-semibold ${hasLogs ? 'text-gray-900' : 'text-gray-400'}`}>{d}</span>
                        {hasLogs && (
                          <div className="absolute bottom-2 left-2 right-2 bg-orange-100 text-orange-700 text-[10px] font-bold py-1 px-2 rounded-md flex items-center gap-1.5 shadow-sm truncate">
                            <ImageIcon size={12} className="shrink-0" /> {logsForDay.length} mục
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "invoices" && (
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-gray-900 tracking-tight">Quản lý Hóa đơn Vật tư</h3>
                <button onClick={() => setIsInvoiceModalOpen(true)} className="flex items-center gap-1.5 text-orange-600 font-semibold text-sm bg-orange-50 hover:bg-orange-100 border border-orange-100 px-4 py-2.5 rounded-lg active:scale-95 transition-colors">
                  <Plus size={16} strokeWidth={2.5} /> Thêm hóa đơn
                </button>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {invoices.length > 0 ? (
                  <div>
                    <div className="p-4 sm:p-5 bg-gray-50 flex justify-between items-center border-b border-gray-100">
                      <span className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Tổng cộng chi phí:</span>
                      <span className="font-bold text-lg text-red-600 font-mono">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalInvoices)}</span>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {invoices.map(inv => (
                        <div key={inv.id} className="p-4 sm:p-5 hover:bg-gray-50 flex items-center justify-between transition-colors">
                          <div className="flex items-center gap-4">
                            {inv.imageUrl ? (
                              <img src={inv.imageUrl} alt="Invoice" className="w-12 h-12 rounded-xl object-cover border border-gray-200 shadow-sm" />
                            ) : (
                              <div className="w-12 h-12 bg-gray-50 text-gray-400 rounded-xl flex items-center justify-center border border-gray-200"><Receipt size={20}/></div>
                            )}
                            <div>
                              <p className="font-bold text-sm text-gray-900">{inv.supplier}</p>
                              <p className="text-xs text-gray-500 mt-1 font-medium">Ngày: {new Date(inv.dateStr).toLocaleDateString('vi-VN')} {inv.note ? `• ${inv.note}` : ''}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-bold font-mono text-base text-gray-900">{new Intl.NumberFormat('vi-VN').format(inv.amount)} đ</span>
                            <button onClick={() => handleDeleteInvoice(inv.id)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"><Trash2 size={16}/></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center flex flex-col items-center">
                    <Receipt className="w-12 h-12 text-gray-300 mb-4" />
                    <p className="text-gray-500 font-medium text-sm">Dự án chưa có hóa đơn nào được lưu.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "logs" && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
              <h3 className="text-base font-bold text-gray-900 tracking-tight mb-8">Lịch sử hoạt động</h3>
              <div className="relative border-l-2 border-gray-100 ml-3 space-y-8">
                {projectLogs.length > 0 ? (
                  projectLogs.map((log) => (
                    <div key={log.id} className="relative pl-6">
                      <div className="absolute w-3 h-3 bg-orange-500 rounded-full -left-[7px] top-1.5 shadow-[0_0_0_4px_white]"></div>
                      <div>
                        <p className="text-xs font-bold text-gray-400 mb-1.5 tracking-wider uppercase">
                          {log.timestamp ? new Date(getMillis(log.timestamp)).toLocaleString('vi-VN') : 'Vừa xong'}
                        </p>
                        <p className="text-sm font-medium text-gray-900">{log.description}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="pl-6 text-sm text-gray-500 font-medium">Hệ thống đang bắt đầu ghi nhận lịch sử.</div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {isLinkQuoteOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setIsLinkQuoteOpen(false)}></div>
          <div className="relative bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-gray-900">Liên kết Báo giá</h3>
              <button onClick={() => setIsLinkQuoteOpen(false)} className="w-8 h-8 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full transition-colors"><X size={18}/></button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {unassignedQuotes.length > 0 ? (
                unassignedQuotes.map(quote => (
                  <div key={quote.id} className="p-4 hover:bg-gray-50 border border-gray-100 rounded-xl mb-2 flex justify-between items-center transition-colors">
                    <div>
                      <p className="font-bold text-sm text-gray-900">{quote.quoteInfo?.projectName || "Báo giá trống"}</p>
                      <p className="text-xs text-gray-500 mt-1 font-medium">{new Date(getMillis(quote.createdAt)).toLocaleDateString('vi-VN')} • {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(quote.totalAfterTax || 0)}</p>
                    </div>
                    <button onClick={() => handleLinkQuoteToProject(quote.id)} className="px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-600 font-bold text-xs rounded-lg transition-colors">Chọn</button>
                  </div>
                ))
              ) : (<div className="text-center p-8 text-gray-500 font-medium text-sm">Không có báo giá tự do nào.</div>)}
            </div>
          </div>
        </div>
      )}

      {isLogModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setIsLogModalOpen(false)}></div>
          <form onSubmit={handleSaveLog} className="relative bg-white rounded-2xl w-full max-w-md shadow-xl animate-in zoom-in-95 duration-200 border border-gray-100">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-gray-900">Thêm nhật ký</h3>
              <button type="button" onClick={() => setIsLogModalOpen(false)} className="w-8 h-8 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full transition-colors"><X size={18}/></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Ngày thực hiện *</label>
                <input required type="date" value={logForm.dateStr} onChange={e=>setLogForm({...logForm, dateStr: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg py-2.5 px-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 font-medium"/>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Link hình ảnh *</label>
                <input required type="url" placeholder="https://..." value={logForm.imageUrl} onChange={e=>setLogForm({...logForm, imageUrl: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg py-2.5 px-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 font-medium"/>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Ghi chú</label>
                <textarea rows={3} value={logForm.note} onChange={e=>setLogForm({...logForm, note: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg py-2.5 px-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 font-medium resize-none"/>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex gap-3 rounded-b-2xl">
              <button type="submit" disabled={isSubmitting} className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-70 text-white font-semibold py-2.5 rounded-lg shadow-sm active:scale-95 transition-all text-sm">{isSubmitting ? "Đang lưu..." : "Lưu nhật ký"}</button>
            </div>
          </form>
        </div>
      )}

      {selectedDayLogs && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setSelectedDayLogs(null)}></div>
          <div className="relative bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-gray-900">Nhật ký thi công</h3>
              <button onClick={() => setSelectedDayLogs(null)} className="w-8 h-8 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full transition-colors"><X size={18}/></button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 max-h-[70vh] overflow-y-auto bg-gray-50/50">
              {selectedDayLogs.map((log: any) => (
                <div key={log.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <img src={log.imageUrl} alt="Thi công" className="w-full h-48 object-cover bg-gray-100" />
                  {log.note && <div className="p-4 text-sm text-gray-700 font-medium leading-relaxed">{log.note}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {isInvoiceModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => setIsInvoiceModalOpen(false)}></div>
          <form onSubmit={handleSaveInvoice} className="relative bg-white rounded-2xl w-full max-w-md shadow-xl animate-in zoom-in-95 duration-200 border border-gray-100 flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-lg text-gray-900">Thêm hóa đơn vật tư</h3>
              <button type="button" onClick={() => setIsInvoiceModalOpen(false)} className="w-8 h-8 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-full transition-colors"><X size={18}/></button>
            </div>
            
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2.5">Ảnh chụp hóa đơn</label>
                {invoiceForm.imageUrl ? (
                  <div className="relative w-full h-40 rounded-xl border border-gray-200 overflow-hidden group shadow-sm">
                    <img src={invoiceForm.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      type="button" 
                      onClick={() => setInvoiceForm({...invoiceForm, imageUrl: ""})} 
                      className="absolute top-2 right-2 bg-gray-900/60 backdrop-blur-sm text-white p-1.5 rounded-full hover:bg-red-500 transition-colors"
                    >
                      <X size={16} strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  <div className="w-full h-40 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 flex flex-col items-center justify-center hover:bg-orange-50 hover:border-orange-300 hover:text-orange-600 transition-colors cursor-pointer relative overflow-hidden group">
                    <input 
                      type="file" 
                      accept="image/*" 
                      capture="environment"
                      onChange={handleInvoiceImageChange} 
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" 
                    />
                    <Camera className="w-8 h-8 text-gray-400 group-hover:text-orange-500 mb-2 transition-colors" />
                    <p className="text-sm text-gray-500 group-hover:text-orange-600 font-medium px-4 text-center transition-colors">
                      Nhấn để chụp hoặc chọn ảnh
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Nhà cung cấp *</label>
                <input required type="text" value={invoiceForm.supplier} onChange={e=>setInvoiceForm({...invoiceForm, supplier: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg py-2.5 px-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 font-medium"/>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Tổng tiền (VNĐ) *</label>
                <input required type="number" value={invoiceForm.amount} onChange={e=>setInvoiceForm({...invoiceForm, amount: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg py-2.5 px-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-base text-gray-900 font-mono font-bold"/>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Ngày xuất *</label>
                <input required type="date" value={invoiceForm.dateStr} onChange={e=>setInvoiceForm({...invoiceForm, dateStr: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg py-2.5 px-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 font-medium"/>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-2">Ghi chú</label>
                <input type="text" value={invoiceForm.note} onChange={e=>setInvoiceForm({...invoiceForm, note: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg py-2.5 px-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 font-medium"/>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex gap-3 rounded-b-2xl shrink-0 border-t border-gray-100">
              <button type="submit" disabled={isSubmitting} className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-70 text-white font-semibold py-2.5 rounded-lg shadow-sm active:scale-95 transition-all text-sm">
                {isSubmitting ? "Đang lưu..." : "Lưu Hóa Đơn"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}