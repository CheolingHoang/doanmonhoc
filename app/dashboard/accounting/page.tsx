"use client";

import { useState, useEffect } from "react";
import { 
  PieChart, X, Loader2, Check, Plus, Receipt
} from "lucide-react";
import { collection, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, increment } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

export default function AccountingPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);

  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success' | 'error'} | null>(null);

  const [budgetForm, setBudgetForm] = useState({ name: "", amount: "" });
  const [invoiceForm, setInvoiceForm] = useState({ vendor: "", amount: "", budgetId: "", dueDate: "", status: "unpaid" });

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const unsubBudgets = onSnapshot(collection(db, "accounting_budgets"), (snap) => {
      setBudgets(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });

    const unsubInvoices = onSnapshot(collection(db, "accounting_invoices"), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a: any, b: any) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
      setInvoices(data);
    });

    return () => { unsubBudgets(); unsubInvoices(); };
  }, []);

  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "accounting_budgets"), {
        name: budgetForm.name,
        budget_total: Number(budgetForm.amount),
        spent: 0,
        createdAt: serverTimestamp()
      });
      showToast("Đã khởi tạo hạng mục ngân sách!");
      setIsBudgetModalOpen(false);
      setBudgetForm({ name: "", amount: "" });
    } catch (error) { showToast("Lỗi hệ thống", "error"); } finally { setIsSubmitting(false); }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.budgetId) return showToast("Vui lòng chọn hạng mục ngân sách", "error");
    setIsSubmitting(true);
    try {
      const amount = Number(invoiceForm.amount);
      await addDoc(collection(db, "accounting_invoices"), {
        ...invoiceForm,
        amount,
        createdAt: serverTimestamp()
      });
      const budgetRef = doc(db, "accounting_budgets", invoiceForm.budgetId);
      await updateDoc(budgetRef, {
        spent: increment(amount)
      });

      showToast("Ghi nhận hóa đơn & cập nhật ngân sách thành công!");
      setIsInvoiceModalOpen(false);
      setInvoiceForm({ vendor: "", amount: "", budgetId: "", dueDate: "", status: "unpaid" });
    } catch (error) { showToast("Lỗi cập nhật tài chính", "error"); } finally { setIsSubmitting(false); }
  };

  const totalBudget = budgets.reduce((acc, curr) => acc + (curr.budget_total || 0), 0);
  const totalSpent = budgets.reduce((acc, curr) => acc + (curr.spent || 0), 0);

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <Loader2 className="animate-spin text-orange-500 w-8 h-8" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-28 md:pb-12 font-sans text-gray-900 selection:bg-orange-100 selection:text-orange-900 relative">
      
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-in slide-in-from-right-5 fade-in duration-300">
          <div className="bg-white px-5 py-3.5 rounded-xl shadow-lg border border-gray-100 flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
               {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
            </div>
            <p className="text-gray-900 font-medium text-sm">{toast.msg}</p>
          </div>
        </div>
      )}

      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-200 px-6 py-4 md:px-8 flex items-center justify-between transition-all shadow-sm">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight leading-none">Kế toán & Ngân sách</h1>
          <p className="text-gray-500 text-sm font-medium mt-1.5">Quản lý dòng tiền và chi phí dự án.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setIsBudgetModalOpen(true)} className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-5 py-2.5 rounded-lg font-medium text-sm active:scale-95 transition-all shadow-sm">
            <Plus size={16} strokeWidth={2.5} /> Ngân sách
          </button>
          <button onClick={() => setIsInvoiceModalOpen(true)} className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-lg font-medium text-sm active:scale-95 transition-all shadow-sm shadow-orange-500/20">
            <Receipt size={16} strokeWidth={2.5} /> Ghi hóa đơn
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 md:px-8 pt-8 space-y-8">
        
        <div className="flex bg-gray-100/50 p-1 rounded-xl border border-gray-200/50 w-fit">
          {['overview', 'budgets', 'invoices'].map(t => (
            <button key={t} onClick={() => setActiveTab(t)} className={`px-5 py-2 rounded-lg text-sm font-semibold capitalize transition-all ${activeTab === t ? 'bg-white text-orange-600 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/50'}`}>
              {t === 'overview' ? 'Tổng quan' : t === 'budgets' ? 'Ngân sách' : 'Hóa đơn'}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-100 shadow-sm">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">Tình trạng chi phí</h3>
                <div className="space-y-6">
                   {budgets.map(b => {
                     const p = (b.spent / b.budget_total) * 100;
                     return (
                       <div key={b.id}>
                         <div className="flex justify-between mb-2.5 font-semibold text-sm text-gray-900">
                           <span>{b.name}</span>
                           <span className={p > 90 ? 'text-red-600' : 'text-gray-500'}>{Math.round(p)}%</span>
                         </div>
                         <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                           <div className={`h-full rounded-full transition-all duration-1000 ${p > 90 ? 'bg-red-500' : 'bg-orange-500'}`} style={{ width: `${Math.min(p, 100)}%` }} />
                         </div>
                       </div>
                     )
                   })}
                   {budgets.length === 0 && (
                     <div className="text-center text-gray-400 text-sm py-8 font-medium">Chưa có hạng mục ngân sách nào.</div>
                   )}
                </div>
              </div>
            </div>
            
            <div className="space-y-6">
              <div className="bg-white border border-gray-100 p-6 md:p-8 rounded-2xl shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                  <PieChart size={100} />
                </div>
                <div className="relative z-10">
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Tổng chi thực tế</p>
                  <h2 className="text-3xl font-bold text-orange-600 tracking-tight">{formatCurrency(totalSpent)}</h2>
                  <div className="mt-6 pt-5 border-t border-gray-100 flex justify-between items-center">
                     <span className="text-sm font-semibold text-gray-500">Ngân sách: {formatCurrency(totalBudget)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'invoices' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
             <div className="overflow-x-auto hide-scrollbar">
               <table className="w-full text-left border-collapse min-w-[600px]">
                 <thead>
                   <tr className="border-b border-gray-100 bg-gray-50/50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                     <th className="px-6 py-4">Nhà cung cấp</th>
                     <th className="px-6 py-4">Hạn thanh toán</th>
                     <th className="px-6 py-4 text-right">Số tiền</th>
                     <th className="px-6 py-4 text-right">Trạng thái</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-100">
                   {invoices.length > 0 ? invoices.map(inv => (
                     <tr key={inv.id} className="text-sm hover:bg-gray-50 transition-colors">
                       <td className="px-6 py-4 font-semibold text-gray-900">{inv.vendor}</td>
                       <td className="px-6 py-4 text-gray-500 font-medium">{new Date(inv.dueDate).toLocaleDateString('vi-VN')}</td>
                       <td className="px-6 py-4 text-right font-bold text-gray-900 font-mono">{formatCurrency(inv.amount)}</td>
                       <td className="px-6 py-4 text-right">
                          <span className={`px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider border ${
                            inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                            inv.status === 'overdue' ? 'bg-red-50 text-red-700 border-red-200' : 
                            'bg-gray-50 text-gray-600 border-gray-200'
                          }`}>
                            {inv.status === 'paid' ? 'Đã trả' : inv.status === 'overdue' ? 'Quá hạn' : 'Chưa trả'}
                          </span>
                       </td>
                     </tr>
                   )) : (
                     <tr><td colSpan={4} className="p-12 text-center text-gray-500 font-medium text-sm">Chưa có hóa đơn nào được ghi nhận.</td></tr>
                   )}
                 </tbody>
               </table>
             </div>
          </div>
        )}

        {activeTab === 'budgets' && (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
             <div className="overflow-x-auto hide-scrollbar">
               <table className="w-full text-left border-collapse min-w-[600px]">
                 <thead>
                   <tr className="border-b border-gray-100 bg-gray-50/50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                     <th className="px-6 py-4">Hạng mục</th>
                     <th className="px-6 py-4 text-right">Ngân sách</th>
                     <th className="px-6 py-4 text-right">Đã chi</th>
                     <th className="px-6 py-4 text-right">Còn lại</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-100">
                   {budgets.length > 0 ? budgets.map(b => {
                     const remaining = b.budget_total - b.spent;
                     return (
                       <tr key={b.id} className="text-sm hover:bg-gray-50 transition-colors">
                         <td className="px-6 py-4 font-semibold text-gray-900">{b.name}</td>
                         <td className="px-6 py-4 text-right font-bold text-gray-900">{formatCurrency(b.budget_total)}</td>
                         <td className="px-6 py-4 text-right font-medium text-orange-600">{formatCurrency(b.spent)}</td>
                         <td className={`px-6 py-4 text-right font-bold ${remaining < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                           {formatCurrency(remaining)}
                         </td>
                       </tr>
                     );
                   }) : (
                     <tr><td colSpan={4} className="p-12 text-center text-gray-500 font-medium text-sm">Chưa có hạng mục ngân sách nào.</td></tr>
                   )}
                 </tbody>
               </table>
             </div>
          </div>
        )}
      </div>

      {isBudgetModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-200" onClick={() => setIsBudgetModalOpen(false)} />
          <form onSubmit={handleCreateBudget} className="relative bg-white w-full max-w-md rounded-2xl p-6 md:p-8 shadow-xl animate-in zoom-in-95 duration-200 border border-gray-100">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-bold text-gray-900 tracking-tight">Tạo ngân sách</h2>
               <button type="button" onClick={() => setIsBudgetModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors"><X size={18}/></button>
             </div>
             
             <div className="space-y-4">
               <div>
                 <label className="text-sm font-semibold text-gray-700 block mb-2">Tên hạng mục *</label>
                 <input required value={budgetForm.name} onChange={e => setBudgetForm({...budgetForm, name: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all" placeholder="Ví dụ: Vật tư phần thô" />
               </div>
               <div>
                 <label className="text-sm font-semibold text-gray-700 block mb-2">Số tiền định mức *</label>
                 <input required type="number" value={budgetForm.amount} onChange={e => setBudgetForm({...budgetForm, amount: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm font-bold text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all" placeholder="0" />
               </div>
             </div>
             
             <button disabled={isSubmitting} className="w-full bg-orange-500 text-white py-3 rounded-lg font-semibold mt-8 hover:bg-orange-600 disabled:opacity-70 active:scale-95 transition-all shadow-sm shadow-orange-500/20 text-sm">
               {isSubmitting ? "Đang lưu..." : "Khởi tạo ngay"}
             </button>
          </form>
        </div>
      )}

      {isInvoiceModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-200" onClick={() => setIsInvoiceModalOpen(false)} />
          <form onSubmit={handleCreateInvoice} className="relative bg-white w-full max-w-md rounded-2xl p-6 md:p-8 shadow-xl animate-in zoom-in-95 duration-200 border border-gray-100">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-xl font-bold text-gray-900 tracking-tight">Ghi nhận hóa đơn</h2>
               <button type="button" onClick={() => setIsInvoiceModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors"><X size={18}/></button>
             </div>
             
             <div className="space-y-4">
               <div>
                 <label className="text-sm font-semibold text-gray-700 block mb-2">Thuộc ngân sách *</label>
                 <select required value={invoiceForm.budgetId} onChange={e => setInvoiceForm({...invoiceForm, budgetId: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm font-medium text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all cursor-pointer appearance-none">
                   <option value="" disabled>-- Chọn hạng mục --</option>
                   {budgets.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                 </select>
               </div>
               <div>
                 <label className="text-sm font-semibold text-gray-700 block mb-2">Nhà cung cấp *</label>
                 <input required value={invoiceForm.vendor} onChange={e => setInvoiceForm({...invoiceForm, vendor: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all" placeholder="Tên đơn vị/cá nhân" />
               </div>
               <div>
                 <label className="text-sm font-semibold text-gray-700 block mb-2">Số tiền thanh toán *</label>
                 <input required type="number" value={invoiceForm.amount} onChange={e => setInvoiceForm({...invoiceForm, amount: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg p-3 text-base font-bold font-mono text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all" placeholder="0" />
               </div>
               
               <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="text-sm font-semibold text-gray-700 block mb-2">Hạn thanh toán *</label>
                   <input required type="date" value={invoiceForm.dueDate} onChange={e => setInvoiceForm({...invoiceForm, dueDate: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm font-medium text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all" />
                 </div>
                 <div>
                   <label className="text-sm font-semibold text-gray-700 block mb-2">Trạng thái *</label>
                   <select value={invoiceForm.status} onChange={e => setInvoiceForm({...invoiceForm, status: e.target.value})} className="w-full bg-white border border-gray-200 rounded-lg p-3 text-sm font-medium text-gray-900 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all cursor-pointer">
                     <option value="unpaid">Chưa trả</option>
                     <option value="paid">Đã trả</option>
                     <option value="overdue">Quá hạn</option>
                   </select>
                 </div>
               </div>
             </div>
             
             <button disabled={isSubmitting} className="w-full bg-orange-500 text-white py-3 rounded-lg font-semibold mt-8 hover:bg-orange-600 disabled:opacity-70 active:scale-95 transition-all shadow-sm shadow-orange-500/20 text-sm">
               {isSubmitting ? "Đang xử lý..." : "Xác nhận hóa đơn"}
             </button>
          </form>
        </div>
      )}

    </div>
  );
}