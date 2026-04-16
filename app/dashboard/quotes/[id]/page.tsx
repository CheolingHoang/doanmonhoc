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
    const fetchQuote = async () => {
      try {
        const docRef = doc(db, "quotes", id as string);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setQuote({ id: docSnap.id, ...docSnap.data() });
        }
      } catch (error) {
        console.error("Lỗi lấy dữ liệu:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchQuote();
  }, [id]);

  const formatCurrency = (amount: number) => {
    if (!amount) return "0";
    return new Intl.NumberFormat("vi-VN").format(amount);
  };

  const toggleVat = async () => {
    const isVatEnabled = quote.tax?.enableVat ?? quote.enableVat ?? false;
    const newVatStatus = !isVatEnabled;
    
    const vatRate = quote.tax?.vatRate ?? quote.vatRate ?? 10;
    const totalBeforeTax = quote.totals?.totalBeforeTax ?? quote.totalBeforeTax ?? 0;
    
    const vatAmount = newVatStatus ? (totalBeforeTax * vatRate) / 100 : 0;
    const totalAfterTax = totalBeforeTax + vatAmount;

    const updatedQuote = {
      ...quote,
      enableVat: newVatStatus,
      totalAfterTax: totalAfterTax,
      vatAmount: vatAmount,
      tax: { ...quote.tax, enableVat: newVatStatus, vatAmount: vatAmount },
      totals: { ...quote.totals, totalAfterTax: totalAfterTax }
    };
    setQuote(updatedQuote);
    
    await updateDoc(doc(db, "quotes", id as string), {
      enableVat: newVatStatus,
      totalAfterTax: totalAfterTax,
      vatAmount: vatAmount,
      "tax.enableVat": newVatStatus,
      "tax.vatAmount": vatAmount,
      "totals.totalAfterTax": totalAfterTax
    });
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Đã copy link! Bạn có thể gửi link này cho khách hàng.");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white"><Loader2 className="w-8 h-8 animate-spin mr-3" /> Đang tải dữ liệu...</div>;
  if (!quote) return <div className="min-h-screen flex items-center justify-center bg-[#050505] text-red-500 font-bold text-xl">Không tìm thấy báo giá!</div>;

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

  let sumMaterial = quote.totals?.sumMaterial ?? 0;
  let sumLabor = quote.totals?.sumLabor ?? 0;
  if (sumMaterial === 0 && sumLabor === 0) {
    items.forEach((item: any) => {
      sumMaterial += (item.quantity * item.materialPrice);
      sumLabor += (item.quantity * item.laborPrice);
    });
  }

  return (
    <div className="bg-[#050505] min-h-screen pb-20 overflow-auto print:bg-white print:p-0">
      
      {/* CSS: ẨN TOÀN BỘ DASHBOARD, CHỈ HIỆN VÙNG GIẤY IN */}
      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
          }
          html, body {
            background-color: white !important;
          }
          
          /* Đoạn này là thần chú diệt gọn Dashboard */
          body * {
            visibility: hidden;
          }
          #print-area, #print-area * {
            visibility: visible;
          }
          #print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
        }
      `}</style>

      {/* THANH ĐIỀU KHIỂN CHI TIẾT */}
      <div className="sticky top-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/10 px-8 py-4 print:hidden shadow-lg">
        <div className="max-w-[1150px] mx-auto flex flex-wrap justify-between items-center gap-4">
          
          <button onClick={() => router.back()} className="flex items-center gap-2 text-white font-bold transition-all bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-lg shadow-lg shadow-emerald-600/20">
            <ArrowLeft size={18} /> Quay lại
          </button>
          
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={toggleVat}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all shadow-lg ${isVatEnabled ? 'bg-indigo-600 text-white shadow-indigo-600/20' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}
            >
              {isVatEnabled ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
              {isVatEnabled ? `ĐANG BẬT VAT (${vatRate}%)` : "ĐANG TẮT VAT"}
            </button>

            <button onClick={copyShareLink} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-all shadow-lg shadow-indigo-600/20">
              <Share2 size={18} /> Gửi link khách xem
            </button>

            <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-white text-black hover:bg-zinc-200 rounded-lg font-bold transition-all shadow-lg">
              <Printer size={18} /> Xuất PDF / In
            </button>
          </div>
        </div>
      </div>

      {/* VÙNG CHỈ ĐỊNH ĐỂ IN (id="print-area") */}
      <div id="print-area" className="pt-8 print:pt-0">
        <div className="max-w-[1150px] mx-auto bg-white text-black p-10 min-h-[790px] shadow-2xl print:shadow-none print:m-0 print:w-full print:p-0 text-[13px]">
          
          {/* HEADER */}
          <div className="flex justify-between items-center border-b-2 border-gray-800 pb-5 mb-5">
            <div className="w-[220px] translate-y-[30px]">
              <img 
                src="/logo.png" 
                alt="Logo Công ty Hoàng Tín" 
                className="w-full h-auto object-contain object-left" 
              />
            </div>
            <div className="text-right">
              <h2 className="text-lg font-bold uppercase text-blue-900">CÔNG TY TNHH XÂY DỰNG THIẾT KẾ NỘI THẤT HOÀNG TÍN</h2>
              <p className="mt-1 text-xs"><strong>Địa chỉ:</strong> 51/3 Đường 36, P.Hiệp Bình Chánh, TP.Thủ Đức, TP.Hồ Chí Minh</p>
              <p className="text-xs"><strong>Điện thoại:</strong> 0909 575 171 - 0703 178 368 - <strong>MST:</strong> 0317500227</p>
              <p className="italic text-xs mt-1">Ngày {date}</p>
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold uppercase mb-1 text-gray-900">Bảng Báo Giá Chi Tiết</h1>
          </div>

          {/* THÔNG TIN */}
          <div className="space-y-2 mb-6">
            <div className="flex">
              <span className="w-24 font-bold">Dự án:</span>
              <span className="flex-1 border-b border-dashed border-gray-400 font-bold text-blue-900 uppercase">{projectName}</span>
            </div>
            <div className="flex">
              <span className="w-24 font-bold">Địa chỉ:</span>
              <span className="flex-1 border-b border-dashed border-gray-400">{location || "..."}</span>
            </div>
          </div>

          {/* BẢNG DỮ LIỆU */}
          <table className="w-full border-collapse border border-gray-800 mb-4 align-top">
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <td rowSpan={2} className="border border-gray-800 p-2 w-10">STT</td>
                <td rowSpan={2} className="border border-gray-800 p-2">Hạng mục công việc</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-12">ĐVT</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-16">Khối lượng</td>
                <td colSpan={2} className="border border-gray-800 p-2 bg-blue-50/50">Đơn giá</td>
                <td colSpan={2} className="border border-gray-800 p-2 bg-emerald-50/50">Thành tiền</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-24 text-red-600 uppercase">Tổng</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-28">Ghi chú</td>
              </tr>
              <tr className="bg-gray-100 font-bold text-center text-[12px]">
                <td className="border border-gray-800 p-1 w-20 bg-blue-50/50">Vật tư</td>
                <td className="border border-gray-800 p-1 w-20 bg-blue-50/50">Nhân công</td>
                <td className="border border-gray-800 p-1 w-24 bg-emerald-50/50">Vật tư</td>
                <td className="border border-gray-800 p-1 w-24 bg-emerald-50/50">Nhân công</td>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any, index: number) => {
                const rowTotal = (item.quantity * item.materialPrice) + (item.quantity * item.laborPrice);
                return (
                  <tr key={item.id || index} className="hover:bg-gray-50">
                    <td className="border border-gray-800 p-2 text-center font-medium">{index + 1}</td>
                    <td className="border border-gray-800 p-2 whitespace-pre-wrap">{item.description}</td>
                    <td className="border border-gray-800 p-2 text-center">{item.unit}</td>
                    <td className="border border-gray-800 p-2 text-center font-bold">{item.quantity}</td>
                    
                    <td className="border border-gray-800 p-2 text-right text-blue-900">{formatCurrency(item.materialPrice)}</td>
                    <td className="border border-gray-800 p-2 text-right text-blue-900">{formatCurrency(item.laborPrice)}</td>

                    <td className="border border-gray-800 p-2 text-right">{formatCurrency(item.quantity * item.materialPrice)}</td>
                    <td className="border border-gray-800 p-2 text-right">{formatCurrency(item.quantity * item.laborPrice)}</td>

                    <td className="border border-gray-800 p-2 text-right font-bold text-red-600 bg-red-50/30">
                      {formatCurrency(rowTotal)}
                    </td>
                    <td className="border border-gray-800 p-2 text-gray-600 text-[12px] whitespace-pre-wrap">{item.note}</td>
                  </tr>
                );
              })}

              <tr className="font-bold bg-gray-50 text-gray-700">
                <td colSpan={6} className="border border-gray-800 p-2 text-right uppercase">Cộng:</td>
                <td className="border border-gray-800 p-2 text-right">{formatCurrency(sumMaterial)}</td>
                <td className="border border-gray-800 p-2 text-right">{formatCurrency(sumLabor)}</td>
                <td className="border border-gray-800 p-2 text-right text-red-600">{formatCurrency(totalBeforeTax)}</td>
                <td className="border border-gray-800 p-2"></td>
              </tr>

              <tr className="font-bold bg-blue-50 text-blue-900 text-[14px]">
                <td colSpan={6} className="border border-gray-800 p-2 text-right uppercase">Tổng giá trị trước thuế:</td>
                <td colSpan={3} className="border border-gray-800 p-2 text-center text-lg">{formatCurrency(totalBeforeTax)}</td>
                <td className="border border-gray-800 p-2"></td>
              </tr>

              {isVatEnabled && (
                <tr className="font-bold bg-gray-50 text-gray-800">
                  <td colSpan={6} className="border border-gray-800 p-2 text-right uppercase">Thuế VAT ({vatRate}%):</td>
                  <td colSpan={3} className="border border-gray-800 p-2 text-center">{formatCurrency(vatAmount)}</td>
                  <td className="border border-gray-800 p-2"></td>
                </tr>
              )}

              {isVatEnabled && (
                <tr className="font-bold bg-gray-100 text-red-700 text-[14px]">
                  <td colSpan={6} className="border border-gray-800 p-3 text-right uppercase">Tổng giá trị sau thuế:</td>
                  <td colSpan={3} className="border border-gray-800 p-3 text-center text-xl">{formatCurrency(totalAfterTax)}</td>
                  <td className="border border-gray-800 p-3"></td>
                </tr>
              )}
            </tbody>
          </table>

          {/* CHỮ KÝ */}
          {signatures.length > 0 && (
            <div className={`flex flex-wrap items-start text-center px-8 mt-12 mb-10 ${signatures.length === 1 ? "justify-end" : "justify-between"}`}>
              {signatures.map((sig: any, index: number) => (
                <div key={sig.id || index} className="w-56 mb-8">
                  <div className="font-bold uppercase text-gray-900">{sig.role}</div>
                  <div className="h-24"></div>
                  <div className="font-bold text-gray-900 inline-block px-4 pb-1">{sig.name}</div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}