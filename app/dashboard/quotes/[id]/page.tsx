"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useParams, useRouter } from "next/navigation";
import { Printer, Share2, ArrowLeft, Loader2, ToggleRight, ToggleLeft } from "lucide-react";

export default function ViewQuotePage() {
  const { id } = useParams();
  const router = useRouter();
  const [quote, setQuote] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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

  const copyShareLink = () => { navigator.clipboard.writeText(window.location.href); alert("Đã copy link! Bạn có thể gửi link này cho khách hàng."); };

  if (loading) return <div className="fixed inset-0 z-[100] bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)] flex items-center justify-center"><div className="bg-white/60 backdrop-blur-xl px-8 py-6 rounded-3xl shadow-xl flex items-center gap-3 text-slate-800 font-bold border border-white/60"><Loader2 className="w-6 h-6 animate-spin text-teal-600" /> Đang tải báo giá...</div></div>;
  if (!quote) return <div className="fixed inset-0 z-[100] bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)] flex items-center justify-center"><div className="bg-rose-50/90 backdrop-blur-xl px-8 py-6 rounded-3xl shadow-xl flex items-center gap-3 text-rose-600 font-bold border border-rose-200">Không tìm thấy báo giá này!</div></div>;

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
    // THÊM CÁC CLASS MỞ KHÓA CHIỀU CAO: print:static print:block print:h-auto print:overflow-visible
    <div className="fixed inset-0 z-[100] bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)] overflow-y-auto pb-20 print:static print:block print:h-auto print:overflow-visible print:bg-white print:p-0 font-sans">
      <div className="fixed top-0 right-0 w-[40rem] h-[40rem] bg-amber-500/20 rounded-full blur-[120px] pointer-events-none z-0 print:hidden"></div>
      <div className="fixed bottom-0 left-0 w-[50rem] h-[50rem] bg-teal-600/20 rounded-full blur-[140px] pointer-events-none z-0 print:hidden"></div>

      {/* CODE CSS MỚI: RẤT SẠCH, CHỈ CÒN ĐỊNH DẠNG GIẤY VÀ BẢNG */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
        }
      ` }} />

      <div className="sticky top-0 z-50 bg-white/60 backdrop-blur-[32px] border-b border-white/60 px-4 sm:px-8 py-4 print:hidden shadow-sm">
        <div className="max-w-[1150px] mx-auto flex flex-wrap justify-between items-center gap-4">
          <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-700 bg-white/50 border border-white/70 hover:bg-white/90 px-4 py-2.5 rounded-xl transition-all font-bold shadow-sm active:scale-95"><ArrowLeft size={18} className="stroke-[2.5]" /> Quay lại</button>
          <div className="flex flex-wrap gap-3">
            <button onClick={toggleVat} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm active:scale-95 border ${isVatEnabled ? 'bg-teal-600 border-teal-600 text-white shadow-teal-600/30' : 'bg-white/50 border-white/70 text-slate-600 hover:text-slate-900 hover:bg-white/80'}`}>
              {isVatEnabled ? <ToggleRight size={20} className="stroke-[2.5]" /> : <ToggleLeft size={20} className="stroke-[2.5]" />} {isVatEnabled ? `ĐANG BẬT VAT (${vatRate}%)` : "ĐANG TẮT VAT"}
            </button>
            <button onClick={copyShareLink} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-white/80 text-slate-700 hover:text-slate-900 hover:shadow-md rounded-xl font-bold transition-all shadow-sm active:scale-95"><Share2 size={18} className="stroke-[2.5]" /> Copy Link Gửi Khách</button>
            <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold transition-all shadow-lg shadow-slate-900/20 active:scale-95"><Printer size={18} className="stroke-[2.5]" /> Xuất PDF / In</button>
          </div>
        </div>
      </div>

      <div id="print-area" className="relative z-10 pt-8 print:pt-0">
        <div className="max-w-[1150px] mx-auto bg-white text-slate-900 p-10 min-h-[790px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] rounded-xl print:shadow-none print:rounded-none print:m-0 print:w-full print:p-0 text-[13px]">
          
          <div className="flex justify-between items-center border-b-2 border-slate-800 pb-5 mb-5">
            <div className="w-[220px] translate-y-[30px]"><img src="/logo.png" alt="Logo" className="w-full h-auto object-contain object-left" /></div>
            <div className="text-right">
              <h2 className="text-lg font-bold uppercase text-slate-900">CÔNG TY TNHH XÂY DỰNG THIẾT KẾ NỘI THẤT HOÀNG TÍN</h2>
              <p className="mt-1 text-xs text-slate-700"><strong>Địa chỉ:</strong> 51/3 Đường 36, P.Hiệp Bình Chánh, TP.Thủ Đức, TP.Hồ Chí Minh</p>
              <p className="text-xs text-slate-700"><strong>Điện thoại:</strong> 0909 575 171 - 0703 178 368 - <strong>MST:</strong> 0317500227</p>
              <p className="italic text-xs mt-1 text-slate-600">Ngày {date}</p>
            </div>
          </div>

          <div className="text-center mb-8"><h1 className="text-2xl font-bold uppercase mb-1 text-slate-900 tracking-wide">Bảng Báo Giá Chi Tiết</h1></div>

          <div className="space-y-3 mb-8">
            <div className="flex items-center"><span className="w-24 font-bold text-slate-700">Dự án:</span><span className="flex-1 border-b border-dashed border-slate-300 font-bold text-teal-800 uppercase pb-1">{projectName}</span></div>
            <div className="flex items-center"><span className="w-24 font-bold text-slate-700">Địa chỉ:</span><span className="flex-1 border-b border-dashed border-slate-300 text-slate-800 pb-1">{location || "..."}</span></div>
          </div>

          <table className="w-full border-collapse border border-slate-800 mb-6 align-top">
            <thead>
              <tr className="bg-slate-100 font-bold text-center text-slate-800">
                <td rowSpan={2} className="border border-slate-800 p-2 w-10">STT</td>
                <td rowSpan={2} className="border border-slate-800 p-2">Hạng mục công việc</td>
                <td rowSpan={2} className="border border-slate-800 p-2 w-12">ĐVT</td>
                <td rowSpan={2} className="border border-slate-800 p-2 w-16">KL</td>
                <td colSpan={2} className="border border-slate-800 p-2 bg-slate-50">Đơn giá</td>
                <td colSpan={2} className="border border-slate-800 p-2 bg-slate-50">Thành tiền</td>
                <td rowSpan={2} className="border border-slate-800 p-2 w-28 text-rose-700 uppercase">Tổng</td>
                <td rowSpan={2} className="border border-slate-800 p-2 w-32">Ghi chú</td>
              </tr>
              <tr className="bg-slate-100 font-bold text-center text-[12px] text-slate-700">
                <td className="border border-slate-800 p-1 w-24 bg-slate-50">Vật tư</td><td className="border border-slate-800 p-1 w-24 bg-slate-50">Nhân công</td>
                <td className="border border-slate-800 p-1 w-28 bg-slate-50">Vật tư</td><td className="border border-slate-800 p-1 w-28 bg-slate-50">Nhân công</td>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any, index: number) => {
                const rowTotal = (item.quantity * item.materialPrice) + (item.quantity * item.laborPrice);
                return (
                  <tr key={item.id || index} className="hover:bg-slate-50/50 transition-colors">
                    <td className="border border-slate-800 p-2 text-center text-slate-600 font-medium">{index + 1}</td>
                    <td className="border border-slate-800 p-2 whitespace-pre-wrap text-slate-900 font-medium">{item.description}</td>
                    <td className="border border-slate-800 p-2 text-center text-slate-800">{item.unit}</td>
                    <td className="border border-slate-800 p-2 text-center text-slate-900 font-bold">{item.quantity}</td>
                    <td className="border border-slate-800 p-2 text-right text-teal-800 font-medium">{formatCurrency(item.materialPrice)}</td>
                    <td className="border border-slate-800 p-2 text-right text-teal-800 font-medium">{formatCurrency(item.laborPrice)}</td>
                    <td className="border border-slate-800 p-2 text-right text-slate-700">{formatCurrency(item.quantity * item.materialPrice)}</td>
                    <td className="border border-slate-800 p-2 text-right text-slate-700">{formatCurrency(item.quantity * item.laborPrice)}</td>
                    <td className="border border-slate-800 p-2 text-right font-bold text-rose-700 bg-rose-50/30">{formatCurrency(rowTotal)}</td>
                    <td className="border border-slate-800 p-2 text-slate-600 text-[12px] whitespace-pre-wrap italic">{item.note}</td>
                  </tr>
                );
              })}
              <tr className="font-bold bg-slate-50 text-slate-800"><td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Cộng:</td><td className="border border-slate-800 p-3 text-right">{formatCurrency(sumMaterial)}</td><td className="border border-slate-800 p-3 text-right">{formatCurrency(sumLabor)}</td><td className="border border-slate-800 p-3 text-right text-rose-700">{formatCurrency(totalBeforeTax)}</td><td className="border border-slate-800 p-3"></td></tr>
              <tr className="font-bold bg-slate-100 text-slate-900 text-[14px]"><td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Tổng giá trị trước thuế:</td><td colSpan={3} className="border border-slate-800 p-3 text-center text-lg">{formatCurrency(totalBeforeTax)}</td><td className="border border-slate-800 p-3"></td></tr>
              {isVatEnabled && <tr className="font-bold bg-slate-50 text-slate-800"><td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Thuế VAT ({vatRate}%):</td><td colSpan={3} className="border border-slate-800 p-3 text-center">{formatCurrency(vatAmount)}</td><td className="border border-slate-800 p-3"></td></tr>}
              {isVatEnabled && <tr className="font-bold bg-slate-200 text-rose-800 text-[14px]"><td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Tổng giá trị sau thuế:</td><td colSpan={3} className="border border-slate-800 p-3 text-center text-xl tracking-wide">{formatCurrency(totalAfterTax)}</td><td className="border border-slate-800 p-3"></td></tr>}
            </tbody>
          </table>

          {signatures.length > 0 && (
            <div className={`flex flex-wrap items-start text-center px-10 mt-16 mb-10 ${signatures.length === 1 ? "justify-end" : "justify-between"}`}>
              {signatures.map((sig: any, index: number) => (
                <div key={sig.id || index} className="w-56 mb-8">
                  <div className="font-bold uppercase text-slate-900">{sig.role}</div>
                  <div className="h-28"></div>
                  <div className="font-bold text-slate-800 inline-block px-4 pb-1 border-b border-slate-300">{sig.name}</div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}