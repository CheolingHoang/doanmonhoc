"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useParams, useRouter } from "next/navigation";
import { Printer, Share2, Loader2, ToggleRight, ToggleLeft, ChevronLeft, Check, X } from "lucide-react";

export default function ViewQuotePage() {
  const { id } = useParams();
  const router = useRouter();
  const [quote, setQuote] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!id) return;
    const fetchQuote = async () => {
      try {
        const docRef = doc(db, "quotes", id as string);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) { setQuote({ id: docSnap.id, ...docSnap.data() }); }
      } catch (error) { console.error("Lỗi lấy dữ liệu:", error); } finally { setLoading(false); }
    };
    fetchQuote();
  }, [id]);

  const formatCurrency = (amount: number) => (!amount) ? "0" : new Intl.NumberFormat("vi-VN").format(amount);

  const toggleVat = async () => {
    const isVatEnabled = quote.tax?.enableVat ?? quote.enableVat ?? false;
    const newVatStatus = !isVatEnabled;
    const vatRate = quote.tax?.vatRate ?? quote.vatRate ?? 10;
    const totalBeforeTax = quote.totals?.totalBeforeTax ?? quote.totalBeforeTax ?? 0;
    const vatAmount = newVatStatus ? (totalBeforeTax * vatRate) / 100 : 0;
    const totalAfterTax = totalBeforeTax + vatAmount;

    setQuote({ ...quote, enableVat: newVatStatus, totalAfterTax, vatAmount, tax: { ...quote.tax, enableVat: newVatStatus, vatAmount }, totals: { ...quote.totals, totalAfterTax } });
    await updateDoc(doc(db, "quotes", id as string), { enableVat: newVatStatus, totalAfterTax, vatAmount, "tax.enableVat": newVatStatus, "tax.vatAmount": vatAmount, "totals.totalAfterTax": totalAfterTax });
  };

  const copyShareLink = () => {
    const clientLink = `${window.location.origin}/client/quote/${id}`;
    navigator.clipboard.writeText(clientLink);
    showToast("Đã copy link! Bạn có thể gửi link này cho khách hàng.");
  };

  if (loading) return (
    <div className="fixed inset-0 z-[100] bg-gray-50 flex items-center justify-center">
      <div className="bg-white px-6 py-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 text-gray-600 font-medium">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" /> Đang tải báo giá...
      </div>
    </div>
  );
  
  if (!quote) return (
    <div className="fixed inset-0 z-[100] bg-gray-50 flex items-center justify-center">
      <div className="bg-white px-6 py-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 text-gray-600 font-medium">
        Không tìm thấy báo giá này!
      </div>
    </div>
  );

  const projectName = quote.quoteInfo?.projectName ?? quote.projectName ?? "Chưa có tên dự án";
  const location = quote.quoteInfo?.location ?? quote.location ?? "";
  const date = quote.quoteInfo?.date ?? quote.date ?? new Date(quote.createdAt).toLocaleDateString("vi-VN");
  const items = quote.items || [];
  const signatures = quote.signatures || [];
  
  const totalBeforeTax = quote.totals?.totalBeforeTax ?? quote.totalBeforeTax ?? 0;
  const isVatEnabled = quote.tax?.enableVat ?? quote.enableVat ?? false;
  const vatRate = quote.tax?.vatRate ?? quote.vatRate ?? 10;
  const vatAmount = quote.tax?.vatAmount ?? quote.vatAmount ?? (isVatEnabled ? (totalBeforeTax * vatRate) / 100 : 0);
  const totalAfterTax = quote.totals?.totalAfterTax ?? quote.totalAfterTax ?? totalBeforeTax;

  let sumMaterial = quote.totals?.sumMaterial ?? 0; let sumLabor = quote.totals?.sumLabor ?? 0;
  if (sumMaterial === 0 && sumLabor === 0) { items.forEach((item: any) => { sumMaterial += (item.quantity * item.materialPrice); sumLabor += (item.quantity * item.laborPrice); }); }

  return (
    <div className="fixed inset-0 z-[100] bg-gray-50 overflow-y-auto pb-20 print:static print:block print:h-auto print:overflow-visible print:bg-white print:p-0 font-sans selection:bg-orange-100 selection:text-orange-900">
      
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-in slide-in-from-top-5 fade-in duration-300 print:hidden">
          <div className="bg-white px-5 py-3.5 rounded-xl shadow-lg border border-gray-100 flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
               {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
            </div>
            <p className="text-gray-900 font-medium text-sm">{toast.message}</p>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
        }
      ` }} />

      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-200 px-6 py-4 print:hidden transition-all shadow-sm">
        <div className="max-w-[1200px] mx-auto flex flex-wrap justify-between items-center gap-4">
          
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="w-10 h-10 rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-600 transition-colors active:scale-95 shadow-sm">
              <ChevronLeft size={20} strokeWidth={2.5} />
            </button>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight hidden sm:block">Xem Báo Giá</h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={toggleVat} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all text-sm border ${isVatEnabled ? 'bg-orange-500 border-orange-500 text-white shadow-sm shadow-orange-500/20' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 shadow-sm'}`}>
              {isVatEnabled ? <ToggleRight size={18} strokeWidth={2.5} /> : <ToggleLeft size={18} strokeWidth={2.5} />} {isVatEnabled ? `VAT BẬT (${vatRate}%)` : "VAT TẮT"}
            </button>
            <button onClick={copyShareLink} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg font-medium transition-all shadow-sm active:scale-95 text-sm">
              <Share2 size={16} strokeWidth={2} /> Copy Link
            </button>
            <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-lg font-medium transition-all shadow-sm active:scale-95 text-sm">
              <Printer size={16} strokeWidth={2} /> In PDF
            </button>
          </div>
        </div>
      </div>

      <div id="print-area" className="relative z-10 pt-10 print:pt-0">
        <div className="max-w-[1200px] mx-auto bg-white text-gray-900 p-12 min-h-[842px] shadow-sm rounded-2xl border border-gray-200 print:shadow-none print:rounded-none print:border-none print:m-0 print:w-full print:p-0">
          
          <div className="flex justify-between items-center border-b border-gray-200 pb-6 mb-8">
            <div className="w-[200px] translate-y-4"><img src="/logo.png" alt="Logo" className="w-full h-auto object-contain object-left" /></div>
            <div className="text-right">
              <h2 className="text-lg font-bold uppercase text-gray-900">CÔNG TY TNHH XÂY DỰNG HOÀNG TÍN</h2>
              <p className="mt-1 text-sm text-gray-600">51/3 Đường 36, P.Hiệp Bình Chánh, TP.Thủ Đức, TP.Hồ Chí Minh</p>
              <p className="text-sm text-gray-600">Điện thoại: 0909 575 171 - MST: 0317500227</p>
              <p className="text-sm mt-2 text-gray-600">Ngày {date}</p>
            </div>
          </div>

          <div className="text-center mb-10"><h1 className="text-2xl font-bold uppercase tracking-wide text-gray-900">Bảng Báo Giá Chi Tiết</h1></div>

          <div className="space-y-4 mb-10">
            <div className="flex items-center text-base"><span className="w-28 font-bold text-gray-600">Dự án:</span><span className="flex-1 border-b border-gray-200 font-bold text-gray-900 uppercase pb-1">{projectName}</span></div>
            <div className="flex items-center text-base"><span className="w-28 font-bold text-gray-600">Địa chỉ:</span><span className="flex-1 border-b border-gray-200 text-gray-900 pb-1">{location || "..."}</span></div>
          </div>

          <table className="w-full border-collapse border border-gray-800 mb-8 text-sm">
            <thead>
              <tr className="bg-gray-100 font-bold text-center text-gray-900">
                <td rowSpan={2} className="border border-gray-800 p-2 w-10">STT</td>
                <td rowSpan={2} className="border border-gray-800 p-2">Hạng mục công việc</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-14">ĐVT</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-16">KL</td>
                <td colSpan={2} className="border border-gray-800 p-2 bg-gray-50">Đơn giá</td>
                <td colSpan={2} className="border border-gray-800 p-2 bg-gray-50">Thành tiền</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-32 font-bold uppercase">Tổng</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-32">Ghi chú</td>
              </tr>
              <tr className="bg-gray-100 font-bold text-center text-xs text-gray-700">
                <td className="border border-gray-800 p-1.5 w-24 bg-gray-50">Vật tư</td><td className="border border-gray-800 p-1.5 w-24 bg-gray-50">Nhân công</td>
                <td className="border border-gray-800 p-1.5 w-28 bg-gray-50">Vật tư</td><td className="border border-gray-800 p-1.5 w-28 bg-gray-50">Nhân công</td>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any, index: number) => {
                const rowTotal = (item.quantity * item.materialPrice) + (item.quantity * item.laborPrice);
                return (
                  <tr key={item.id || index} className="hover:bg-gray-50 transition-colors">
                    <td className="border border-gray-800 p-3 text-center text-gray-600">{index + 1}</td>
                    <td className="border border-gray-800 p-3 whitespace-pre-wrap text-gray-900 font-medium">{item.description}</td>
                    <td className="border border-gray-800 p-3 text-center text-gray-900">{item.unit}</td>
                    <td className="border border-gray-800 p-3 text-center text-gray-900 font-bold">{item.quantity}</td>
                    <td className="border border-gray-800 p-3 text-right text-gray-900 font-medium">{formatCurrency(item.materialPrice)}</td>
                    <td className="border border-gray-800 p-3 text-right text-gray-900 font-medium">{formatCurrency(item.laborPrice)}</td>
                    <td className="border border-gray-800 p-3 text-right text-gray-700">{formatCurrency(item.quantity * item.materialPrice)}</td>
                    <td className="border border-gray-800 p-3 text-right text-gray-700">{formatCurrency(item.quantity * item.laborPrice)}</td>
                    <td className="border border-gray-800 p-3 text-right font-bold text-gray-900 bg-gray-50/50">{formatCurrency(rowTotal)}</td>
                    <td className="border border-gray-800 p-3 text-gray-600 text-xs whitespace-pre-wrap italic">{item.note}</td>
                  </tr>
                );
              })}
              <tr className="font-bold bg-gray-100 text-gray-900"><td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Cộng:</td><td className="border border-gray-800 p-4 text-right">{formatCurrency(sumMaterial)}</td><td className="border border-gray-800 p-4 text-right">{formatCurrency(sumLabor)}</td><td className="border border-gray-800 p-4 text-right font-bold text-orange-600">{formatCurrency(totalBeforeTax)}</td><td className="border border-gray-800 p-4"></td></tr>
              <tr className="font-bold bg-gray-50 text-gray-900 text-base"><td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Tổng giá trị trước thuế:</td><td colSpan={3} className="border border-gray-800 p-4 text-center text-lg">{formatCurrency(totalBeforeTax)}</td><td className="border border-gray-800 p-4"></td></tr>
              {isVatEnabled && <tr className="font-bold bg-gray-100 text-gray-900"><td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Thuế VAT ({vatRate}%):</td><td colSpan={3} className="border border-gray-800 p-4 text-center">{formatCurrency(vatAmount)}</td><td className="border border-gray-800 p-4"></td></tr>}
              {isVatEnabled && <tr className="font-bold bg-gray-50 text-gray-900 text-base"><td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Tổng giá trị sau thuế:</td><td colSpan={3} className="border border-gray-800 p-4 text-center text-lg text-orange-600">{formatCurrency(totalAfterTax)}</td><td className="border border-gray-800 p-4"></td></tr>}
            </tbody>
          </table>

          {signatures.length > 0 && (
            <div className={`flex flex-wrap items-start text-center px-12 mt-20 mb-12 ${signatures.length === 1 ? "justify-end" : "justify-between"}`}>
              {signatures.map((sig: any, index: number) => (
                <div key={sig.id || index} className="w-64 mb-8">
                  <div className="font-bold uppercase text-gray-900 tracking-wide">{sig.role}</div>
                  <div className="h-32"></div>
                  <div className="font-bold text-gray-900 inline-block px-6 pb-2 border-b border-gray-300">{sig.name}</div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}