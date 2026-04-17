"use client";

import { useState, useEffect } from "react";
import { Printer, Save, Plus, Trash2, X, Loader2, ArrowLeft } from "lucide-react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useRouter, useParams } from "next/navigation";

interface QuoteItem {
  id: string;
  description: string;
  unit: string;
  quantity: number;
  materialPrice: number;
  laborPrice: number;
  note: string;
}

interface Signature {
  id: string;
  role: string;
  name: string;
}

export default function EditQuotePage() {
  const { id } = useParams();
  const router = useRouter();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [quoteInfo, setQuoteInfo] = useState({
    projectName: "",
    location: "",
    date: "",
  });

  const [items, setItems] = useState<QuoteItem[]>([]);
  const [enableVat, setEnableVat] = useState(false);
  const [vatRate, setVatRate] = useState<number>(10);
  const [signatures, setSignatures] = useState<Signature[]>([]);

  // Kéo dữ liệu cũ từ Firebase về
  useEffect(() => {
    if (!id) return;
    const fetchQuote = async () => {
      try {
        const docRef = doc(db, "quotes", id as string);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          
          setQuoteInfo({
            projectName: data.quoteInfo?.projectName ?? data.projectName ?? "",
            location: data.quoteInfo?.location ?? data.location ?? "",
            date: data.quoteInfo?.date ?? data.date ?? new Date().toLocaleDateString("vi-VN")
          });
          
          setItems(data.items || []);
          setSignatures(data.signatures || []);
          setEnableVat(data.tax?.enableVat ?? data.enableVat ?? false);
          setVatRate(data.tax?.vatRate ?? data.vatRate ?? 10);
        } else {
          alert("Không tìm thấy báo giá này!");
          router.push("/dashboard/quotes");
        }
      } catch (error) {
        console.error("Lỗi lấy dữ liệu:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchQuote();
  }, [id, router]);

  const formatNumber = (num: number) => {
    if (!num || num === 0) return "";
    return new Intl.NumberFormat("vi-VN").format(num);
  };

  let sumMaterial = 0;
  let sumLabor = 0;
  items.forEach(item => {
    sumMaterial += item.quantity * item.materialPrice;
    sumLabor += item.quantity * item.laborPrice;
  });
  const totalBeforeTax = sumMaterial + sumLabor;
  const vatAmount = enableVat ? (totalBeforeTax * vatRate) / 100 : 0;
  const totalAfterTax = totalBeforeTax + vatAmount;

  const handleMoneyInput = (itemId: string, field: "materialPrice" | "laborPrice", val: string) => {
    const numericValue = Number(val.replace(/\D/g, ""));
    setItems(items.map(item => item.id === itemId ? { ...item, [field]: numericValue } : item));
  };

  const handleItemChange = (itemId: string, field: keyof QuoteItem, value: any) => {
    setItems(items.map(item => item.id === itemId ? { ...item, [field]: value } : item));
  };

  const autoResize = (e: any) => {
    e.target.style.height = "inherit";
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  const handleSave = async () => {
    if (!quoteInfo.projectName) return alert("Vui lòng nhập tên dự án!");
    setIsSaving(true);
    try {
      await updateDoc(doc(db, "quotes", id as string), {
        quoteInfo,
        projectName: quoteInfo.projectName,
        location: quoteInfo.location,
        date: quoteInfo.date,
        items,
        enableVat,
        vatRate,
        vatAmount,
        totalBeforeTax,
        totalAfterTax,
        signatures,
        totals: {
          sumMaterial,
          sumLabor,
          totalBeforeTax,
          totalAfterTax
        },
        tax: {
          enableVat,
          vatRate,
          vatAmount
        }
      });
      alert("Đã cập nhật báo giá thành công!");
      router.push(`/dashboard/quotes/${id}`); // Trở về trang Xem sau khi lưu
    } catch (e: any) {
      console.error(e);
      alert("Lỗi kết nối! " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Màn hình Loading sang trọng
  if (isLoading) return (
    <div className="fixed inset-0 z-[100] bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)] flex items-center justify-center">
      <div className="bg-white/60 backdrop-blur-xl px-8 py-6 rounded-3xl shadow-xl flex items-center gap-3 text-slate-800 font-bold border border-white/60">
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" /> Đang tải dữ liệu báo giá...
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)] overflow-y-auto pb-20 print:static print:block print:h-auto print:overflow-visible print:bg-white print:p-0 font-sans">
      
      {/* Khối màu bắt sáng nền */}
      <div className="fixed top-0 right-0 w-[40rem] h-[40rem] bg-amber-500/20 rounded-full blur-[120px] pointer-events-none z-0 print:hidden"></div>
      <div className="fixed bottom-0 left-0 w-[50rem] h-[50rem] bg-teal-600/20 rounded-full blur-[140px] pointer-events-none z-0 print:hidden"></div>

      {/* CHUẨN HOÁ CSS PDF (XÓA LỖI TURBOPACK VÀ TRÀN TRANG) */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
        }
      ` }} />

      {/* THANH ĐIỀU KHIỂN CHI TIẾT */}
      <div className="sticky top-0 z-50 bg-white/60 backdrop-blur-[32px] border-b border-white/60 px-4 sm:px-8 py-4 print:hidden shadow-sm">
        <div className="max-w-[1150px] mx-auto flex flex-wrap justify-between items-center gap-4">
          
          <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-700 bg-white/50 border border-white/70 hover:bg-white/90 px-4 py-2.5 rounded-xl transition-all font-bold shadow-sm active:scale-95">
            <ArrowLeft size={18} className="stroke-[2.5]" /> Hủy sửa
          </button>
          
          <div className="flex gap-3">
            <button onClick={() => window.print()} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-white/80 text-slate-700 hover:text-slate-900 hover:shadow-md rounded-xl font-bold transition-all shadow-sm active:scale-95">
              <Printer size={18} className="stroke-[2.5]" /> In PDF
            </button>
            <button onClick={handleSave} disabled={isSaving} className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold transition-all shadow-lg shadow-slate-900/20 active:scale-95">
              {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5 stroke-[2.5]" />}
              Lưu thay đổi
            </button>
          </div>
        </div>
      </div>

      {/* TỜ GIẤY A4 3D */}
      <div id="print-area" className="relative z-10 pt-8 print:pt-0">
        <div className="max-w-[1150px] mx-auto bg-white text-slate-900 p-10 min-h-[790px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] rounded-xl print:shadow-none print:rounded-none print:m-0 print:w-full print:p-0 text-[13px]">
          
          {/* HEADER TỜ A4 */}
          <div className="flex justify-between items-center border-b-2 border-slate-800 pb-5 mb-5">
            <div className="w-[220px] translate-y-[30px]">
              <img 
                src="/logo.png" 
                alt="Logo Công ty Hoàng Tín" 
                className="w-full h-auto object-contain object-left" 
              />
            </div>
            <div className="text-right">
              <h2 className="text-lg font-bold uppercase text-slate-900">CÔNG TY TNHH XÂY DỰNG THIẾT KẾ NỘI THẤT HOÀNG TÍN</h2>
              <p className="mt-1 text-xs text-slate-700"><strong>Địa chỉ:</strong> 51/3 Đường 36, P.Hiệp Bình Chánh, TP.Thủ Đức, TP.Hồ Chí Minh</p>
              <p className="text-xs text-slate-700"><strong>Điện thoại:</strong> 0909 575 171 - 0703 178 368 - <strong>MST:</strong> 0317500227</p>
              <div className="italic text-xs mt-1 flex justify-end gap-1 items-center text-slate-600">
                Ngày <input type="text" value={quoteInfo.date} onChange={e => setQuoteInfo({...quoteInfo, date: e.target.value})} className="outline-none border-b border-dashed border-slate-400 w-24 text-center font-medium bg-transparent text-slate-900" />
              </div>
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold uppercase mb-1 text-slate-900 tracking-wide">
              Bảng Báo Giá Thi Công
            </h1>
          </div>

          {/* INFO */}
          <div className="space-y-3 mb-8">
            <div className="flex items-center">
              <span className="w-24 font-bold text-slate-700">Dự án:</span>
              <input type="text" value={quoteInfo.projectName} onChange={e => setQuoteInfo({...quoteInfo, projectName: e.target.value})} className="flex-1 outline-none border-b border-dashed border-slate-300 font-bold text-teal-800 uppercase bg-transparent py-1" placeholder="Nhập tên dự án..." />
            </div>
            <div className="flex items-center">
              <span className="w-24 font-bold text-slate-700">Địa chỉ:</span>
              <input type="text" value={quoteInfo.location} onChange={e => setQuoteInfo({...quoteInfo, location: e.target.value})} className="flex-1 outline-none border-b border-dashed border-slate-300 bg-transparent py-1 text-slate-800" placeholder="Nhập địa chỉ dự án..." />
            </div>
          </div>

          {/* TABLE CHI TIẾT */}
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
                <td rowSpan={2} className="print:hidden border-none w-8"></td>
              </tr>
              <tr className="bg-slate-100 font-bold text-center text-[12px] text-slate-700">
                <td className="border border-slate-800 p-1 w-24 bg-slate-50">Vật tư</td>
                <td className="border border-slate-800 p-1 w-24 bg-slate-50">Nhân công</td>
                <td className="border border-slate-800 p-1 w-28 bg-slate-50">Vật tư</td>
                <td className="border border-slate-800 p-1 w-28 bg-slate-50">Nhân công</td>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const rowTotal = (item.quantity * item.materialPrice) + (item.quantity * item.laborPrice);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 group transition-colors">
                    <td className="border border-slate-800 p-2 text-center text-slate-600">{index + 1}</td>
                    <td className="border border-slate-800 p-1.5">
                      <textarea rows={1} value={item.description} onInput={autoResize} onChange={e => handleItemChange(item.id, "description", e.target.value)} className="w-full outline-none resize-none overflow-hidden block bg-transparent font-medium text-slate-900" placeholder="..." />
                    </td>
                    <td className="border border-slate-800 p-1.5">
                      <input type="text" value={item.unit} onChange={e => handleItemChange(item.id, "unit", e.target.value)} className="w-full text-center outline-none bg-transparent text-slate-800" placeholder="-" />
                    </td>
                    <td className="border border-slate-800 p-1.5">
                      <input type="number" value={item.quantity || ""} onChange={e => handleItemChange(item.id, "quantity", Number(e.target.value))} className="w-full text-center outline-none font-bold bg-transparent text-slate-900" placeholder="0" />
                    </td>
                    <td className="border border-slate-800 p-1.5">
                      <input type="text" value={formatNumber(item.materialPrice)} onChange={e => handleMoneyInput(item.id, "materialPrice", e.target.value)} className="w-full text-right outline-none bg-transparent text-teal-800 font-medium" placeholder="0" />
                    </td>
                    <td className="border border-slate-800 p-1.5">
                      <input type="text" value={formatNumber(item.laborPrice)} onChange={e => handleMoneyInput(item.id, "laborPrice", e.target.value)} className="w-full text-right outline-none bg-transparent text-teal-800 font-medium" placeholder="0" />
                    </td>
                    <td className="border border-slate-800 p-2 text-right text-slate-700">{formatNumber(item.quantity * item.materialPrice)}</td>
                    <td className="border border-slate-800 p-2 text-right text-slate-700">{formatNumber(item.quantity * item.laborPrice)}</td>
                    <td className="border border-slate-800 p-2 text-right font-bold text-rose-700 bg-rose-50/30">
                      {formatNumber(rowTotal)}
                    </td>
                    <td className="border border-slate-800 p-1.5">
                      <textarea rows={1} value={item.note} onInput={autoResize} onChange={e => handleItemChange(item.id, "note", e.target.value)} className="w-full outline-none resize-none overflow-hidden text-[11px] bg-transparent text-slate-600 italic" placeholder="..." />
                    </td>
                    <td className="print:hidden p-1 text-center align-middle">
                      <button onClick={() => setItems(items.filter(i => i.id !== item.id))} className="text-rose-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-rose-50 rounded-lg"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                );
              })}

              <tr className="font-bold bg-slate-50 text-slate-800">
                <td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Cộng:</td>
                <td className="border border-slate-800 p-3 text-right">{formatNumber(sumMaterial)}</td>
                <td className="border border-slate-800 p-3 text-right">{formatNumber(sumLabor)}</td>
                <td className="border border-slate-800 p-3 text-right text-rose-700">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-slate-800 p-3"></td>
                <td className="print:hidden"></td>
              </tr>

              <tr className="font-bold bg-slate-100 text-slate-900 text-[14px]">
                <td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Tổng giá trị trước thuế:</td>
                <td colSpan={3} className="border border-slate-800 p-3 text-center text-lg">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-slate-800 p-3"></td>
                <td className="print:hidden"></td>
              </tr>

              {enableVat && (
                <tr className="font-bold bg-slate-50 text-slate-800">
                  <td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Thuế VAT ({vatRate}%):</td>
                  <td colSpan={3} className="border border-slate-800 p-3 text-center">{formatNumber(vatAmount)}</td>
                  <td className="border border-slate-800 p-3"></td>
                  <td className="print:hidden"></td>
                </tr>
              )}

              {enableVat && (
                <tr className="font-bold bg-slate-200 text-rose-800 text-[14px]">
                  <td colSpan={6} className="border border-slate-800 p-3 text-right uppercase">Tổng giá trị sau thuế:</td>
                  <td colSpan={3} className="border border-slate-800 p-3 text-center text-xl tracking-wide">{formatNumber(totalAfterTax)}</td>
                  <td className="border border-slate-800 p-3"></td>
                  <td className="print:hidden"></td>
                </tr>
              )}
            </tbody>
          </table>

          {/* CONTROLS */}
          <div className="flex flex-wrap gap-4 mt-6 print:hidden items-center p-5 bg-slate-50/50 border border-dashed border-slate-300 rounded-2xl">
            <button onClick={() => setItems([...items, { id: Date.now().toString(), description: "", unit: "", quantity: 1, materialPrice: 0, laborPrice: 0, note: "" }])} className="flex items-center gap-2 text-teal-700 font-bold border-2 border-teal-600/30 px-5 py-2.5 rounded-xl hover:bg-teal-50 hover:border-teal-600 transition-all bg-white active:scale-95 shadow-sm">
              <Plus size={18} className="stroke-[2.5]" /> Thêm hạng mục
            </button>
            <div className="w-px h-8 bg-slate-300 mx-2"></div>
            <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
              <input type="checkbox" checked={enableVat} onChange={e => setEnableVat(e.target.checked)} id="vat" className="w-4 h-4 cursor-pointer accent-teal-600" />
              <label htmlFor="vat" className="text-sm font-bold cursor-pointer text-slate-700">Áp dụng thuế VAT</label>
              {enableVat && (
                <div className="flex items-center gap-1 ml-2 border-l border-slate-200 pl-3">
                  <input type="number" value={vatRate} onChange={e => setVatRate(Number(e.target.value))} className="w-14 border border-slate-300 rounded-lg px-2 py-1 text-center outline-none focus:border-teal-500 font-bold text-teal-700 bg-slate-50" />
                  <span className="font-bold text-slate-500">%</span>
                </div>
              )}
            </div>
          </div>

          {/* CHỮ KÝ */}
          <div className="relative mt-16 mb-10">
            <div className={`flex flex-wrap items-start text-center px-10 ${signatures.length === 1 ? "justify-end" : "justify-between"}`}>
              {signatures.map(sig => (
                <div key={sig.id} className="w-56 mb-8 group relative">
                  <input type="text" value={sig.role} onChange={e => setSignatures(signatures.map(s => s.id === sig.id ? {...s, role: e.target.value} : s))} className="w-full text-center font-bold outline-none uppercase bg-transparent text-slate-900" placeholder="Chức vụ..." />
                  <div className="h-28"></div>
                  <input type="text" value={sig.name} onChange={e => setSignatures(signatures.map(s => s.id === sig.id ? {...s, name: e.target.value} : s))} className="w-full text-center font-bold outline-none bg-transparent text-slate-800 border-b border-transparent hover:border-slate-300 transition-colors focus:border-slate-400" placeholder="Ký và ghi rõ họ tên..." />
                  <button onClick={() => setSignatures(signatures.filter(s => s.id !== sig.id))} className="absolute -top-2 -right-4 text-rose-400 opacity-0 group-hover:opacity-100 print:hidden hover:text-rose-600 p-1 hover:bg-rose-50 rounded-md transition-all"><X size={16}/></button>
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-4 print:hidden">
              <button onClick={() => setSignatures([...signatures, { id: Date.now().toString(), role: "Chức vụ mới", name: "" }])} className="p-2.5 bg-slate-50 rounded-full hover:bg-slate-100 border border-slate-300 border-dashed text-slate-400 hover:text-teal-600 transition-colors active:scale-95 shadow-sm">
                <Plus size={20} className="stroke-[2.5]" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}