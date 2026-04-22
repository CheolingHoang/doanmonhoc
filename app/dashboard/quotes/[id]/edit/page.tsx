"use client";

import { useState, useEffect } from "react";
import { Printer, Save, Plus, Trash2, X, Loader2, ArrowLeft } from "lucide-react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useRouter, useParams } from "next/navigation";

interface QuoteItem { id: string; description: string; unit: string; quantity: number; materialPrice: number; laborPrice: number; note: string; }
interface Signature { id: string; role: string; name: string; }

export default function EditQuotePage() {
  const { id } = useParams();
  const router = useRouter();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [quoteInfo, setQuoteInfo] = useState({ projectName: "", location: "", date: "" });
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [enableVat, setEnableVat] = useState(false);
  const [vatRate, setVatRate] = useState<number>(10);
  const [signatures, setSignatures] = useState<Signature[]>([]);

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
      } catch (error) { console.error("Lỗi lấy dữ liệu:", error); } finally { setIsLoading(false); }
    };
    fetchQuote();
  }, [id, router]);

  const formatNumber = (num: number) => {
    if (!num || num === 0) return "";
    return new Intl.NumberFormat("vi-VN").format(num);
  };

  let sumMaterial = 0; let sumLabor = 0;
  items.forEach(item => { sumMaterial += item.quantity * item.materialPrice; sumLabor += item.quantity * item.laborPrice; });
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
        quoteInfo, projectName: quoteInfo.projectName, location: quoteInfo.location, date: quoteInfo.date,
        items, enableVat, vatRate, vatAmount, totalBeforeTax, totalAfterTax, signatures,
        totals: { sumMaterial, sumLabor, totalBeforeTax, totalAfterTax }, tax: { enableVat, vatRate, vatAmount }
      });
      alert("Đã cập nhật báo giá thành công!");
      router.push(`/dashboard/quotes/${id}`); 
    } catch (e: any) { alert("Lỗi kết nối! " + e.message); } finally { setIsSaving(false); }
  };

  if (isLoading) return (
    <div className="fixed inset-0 z-[100] bg-gray-50 flex items-center justify-center">
      <div className="bg-white px-6 py-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 text-gray-600 font-medium">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" /> Đang tải dữ liệu báo giá...
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] bg-gray-50 overflow-y-auto pb-20 print:static print:block print:h-auto print:overflow-visible print:bg-white print:p-0 font-sans selection:bg-orange-100 selection:text-orange-900">
      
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
          
          <button onClick={() => router.back()} className="flex items-center gap-2 bg-white text-gray-700 border border-gray-200 px-5 py-2.5 rounded-lg font-medium transition-transform active:scale-95 text-sm shadow-sm hover:bg-gray-50">
            <ArrowLeft size={16} /> Hủy sửa
          </button>
          
          <div className="flex gap-3">
            <button onClick={() => window.print()} className="flex items-center gap-2 bg-white text-gray-700 border border-gray-200 px-5 py-2.5 rounded-lg font-medium transition-transform active:scale-95 text-sm shadow-sm hover:bg-gray-50">
              <Printer size={16} /> In PDF
            </button>
            <button onClick={handleSave} disabled={isSaving} className="flex items-center gap-2 bg-orange-500 text-white hover:bg-orange-600 px-6 py-2.5 rounded-lg font-medium transition-transform active:scale-95 text-sm disabled:opacity-70 shadow-sm shadow-orange-500/20">
              {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save size={18} />} Lưu thay đổi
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
              <div className="text-sm mt-2 flex justify-end gap-2 items-center text-gray-600">
                Ngày <input type="text" value={quoteInfo.date} onChange={e => setQuoteInfo({...quoteInfo, date: e.target.value})} className="outline-none border-b border-gray-300 w-24 text-center font-medium bg-transparent text-gray-900" />
              </div>
            </div>
          </div>

          <div className="text-center mb-10"><h1 className="text-2xl font-bold uppercase tracking-wide text-gray-900">Bảng Báo Giá Thi Công</h1></div>

          <div className="space-y-4 mb-10">
            <div className="flex items-center text-base"><span className="w-28 font-bold text-gray-600">Dự án:</span><input type="text" value={quoteInfo.projectName} onChange={e => setQuoteInfo({...quoteInfo, projectName: e.target.value})} className="flex-1 outline-none border-b border-gray-200 font-bold text-gray-900 uppercase bg-transparent py-1" placeholder="..." /></div>
            <div className="flex items-center text-base"><span className="w-28 font-bold text-gray-600">Địa chỉ:</span><input type="text" value={quoteInfo.location} onChange={e => setQuoteInfo({...quoteInfo, location: e.target.value})} className="flex-1 outline-none border-b border-gray-200 bg-transparent py-1 text-gray-900" placeholder="..." /></div>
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
                <td rowSpan={2} className="print:hidden border-none w-8"></td>
              </tr>
              <tr className="bg-gray-100 font-bold text-center text-xs text-gray-700">
                <td className="border border-gray-800 p-1.5 w-24 bg-gray-50">Vật tư</td><td className="border border-gray-800 p-1.5 w-24 bg-gray-50">Nhân công</td>
                <td className="border border-gray-800 p-1.5 w-28 bg-gray-50">Vật tư</td><td className="border border-gray-800 p-1.5 w-28 bg-gray-50">Nhân công</td>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const rowTotal = (item.quantity * item.materialPrice) + (item.quantity * item.laborPrice);
                return (
                  <tr key={item.id} className="hover:bg-gray-50 group transition-colors">
                    <td className="border border-gray-800 p-2 text-center text-gray-600">{index + 1}</td>
                    <td className="border border-gray-800 p-2"><textarea rows={1} value={item.description} onInput={autoResize} onChange={e => handleItemChange(item.id, "description", e.target.value)} className="w-full outline-none resize-none overflow-hidden block bg-transparent font-medium text-gray-900" placeholder="..." /></td>
                    <td className="border border-gray-800 p-2"><input type="text" value={item.unit} onChange={e => handleItemChange(item.id, "unit", e.target.value)} className="w-full text-center outline-none bg-transparent text-gray-900" placeholder="-" /></td>
                    <td className="border border-gray-800 p-2"><input type="number" value={item.quantity || ""} onChange={e => handleItemChange(item.id, "quantity", Number(e.target.value))} className="w-full text-center outline-none font-bold bg-transparent text-gray-900" placeholder="0" /></td>
                    <td className="border border-gray-800 p-2"><input type="text" value={formatNumber(item.materialPrice)} onChange={e => handleMoneyInput(item.id, "materialPrice", e.target.value)} className="w-full text-right outline-none bg-transparent text-gray-900 font-medium" placeholder="0" /></td>
                    <td className="border border-gray-800 p-2"><input type="text" value={formatNumber(item.laborPrice)} onChange={e => handleMoneyInput(item.id, "laborPrice", e.target.value)} className="w-full text-right outline-none bg-transparent text-gray-900 font-medium" placeholder="0" /></td>
                    <td className="border border-gray-800 p-2 text-right text-gray-700">{formatNumber(item.quantity * item.materialPrice)}</td>
                    <td className="border border-gray-800 p-2 text-right text-gray-700">{formatNumber(item.quantity * item.laborPrice)}</td>
                    <td className="border border-gray-800 p-2 text-right font-bold text-gray-900 bg-gray-50/50">{formatNumber(rowTotal)}</td>
                    <td className="border border-gray-800 p-2"><textarea rows={1} value={item.note} onInput={autoResize} onChange={e => handleItemChange(item.id, "note", e.target.value)} className="w-full outline-none resize-none overflow-hidden text-xs bg-transparent text-gray-600" placeholder="..." /></td>
                    <td className="print:hidden p-1 text-center align-middle"><button onClick={() => setItems(items.filter(i => i.id !== item.id))} className="text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-full"><Trash2 size={16} /></button></td>
                  </tr>
                );
              })}
              <tr className="font-bold bg-gray-100 text-gray-900">
                <td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Cộng:</td>
                <td className="border border-gray-800 p-4 text-right">{formatNumber(sumMaterial)}</td>
                <td className="border border-gray-800 p-4 text-right">{formatNumber(sumLabor)}</td>
                <td className="border border-gray-800 p-4 text-right font-bold text-orange-600">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-gray-800 p-4"></td>
                <td className="print:hidden"></td>
              </tr>
              <tr className="font-bold bg-gray-50 text-gray-900 text-base">
                <td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Tổng giá trị trước thuế:</td>
                <td colSpan={3} className="border border-gray-800 p-4 text-center text-lg">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-gray-800 p-4"></td>
                <td className="print:hidden"></td>
              </tr>
              {enableVat && (
                <tr className="font-bold bg-gray-100 text-gray-900">
                  <td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Thuế VAT ({vatRate}%):</td>
                  <td colSpan={3} className="border border-gray-800 p-4 text-center">{formatNumber(vatAmount)}</td>
                  <td className="border border-gray-800 p-4"></td>
                  <td className="print:hidden"></td>
                </tr>
              )}
              {enableVat && (
                <tr className="font-bold bg-gray-50 text-gray-900 text-base">
                  <td colSpan={6} className="border border-gray-800 p-4 text-right uppercase tracking-wide">Tổng giá trị sau thuế:</td>
                  <td colSpan={3} className="border border-gray-800 p-4 text-center text-lg text-orange-600">{formatNumber(totalAfterTax)}</td>
                  <td className="border border-gray-800 p-4"></td>
                  <td className="print:hidden"></td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="flex flex-wrap gap-4 mt-8 print:hidden items-center p-5 bg-gray-50 border border-gray-200 rounded-xl shadow-sm">
            <button onClick={() => setItems([...items, { id: Date.now().toString(), description: "", unit: "", quantity: 1, materialPrice: 0, laborPrice: 0, note: "" }])} className="flex items-center gap-2 text-gray-700 font-medium bg-white border border-gray-200 px-5 py-2.5 rounded-lg hover:bg-gray-100 transition-colors shadow-sm active:scale-95 text-sm"><Plus size={18} strokeWidth={2} /> Thêm hạng mục</button>
            <div className="w-px h-6 bg-gray-300 mx-1"></div>
            <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-lg border border-gray-200 shadow-sm">
              <input type="checkbox" checked={enableVat} onChange={e => setEnableVat(e.target.checked)} id="vat" className="w-4.5 h-4.5 cursor-pointer accent-orange-500" />
              <label htmlFor="vat" className="text-sm font-medium text-gray-900 cursor-pointer">Áp dụng thuế VAT</label>
              {enableVat && (
                <div className="flex items-center gap-2 ml-4 border-l border-gray-200 pl-4">
                  <input type="number" value={vatRate} onChange={e => setVatRate(Number(e.target.value))} className="w-14 border border-gray-300 rounded-md px-2 py-1 text-center outline-none focus:border-orange-500 font-bold text-gray-900 bg-gray-50 text-sm" />
                  <span className="font-bold text-gray-500 text-sm">%</span>
                </div>
              )}
            </div>
          </div>

          <div className="relative mt-20 mb-12">
            <div className={`flex flex-wrap items-start text-center px-12 ${signatures.length === 1 ? "justify-end" : "justify-between"}`}>
              {signatures.map(sig => (
                <div key={sig.id} className="w-64 mb-8 group relative">
                  <input type="text" value={sig.role} onChange={e => setSignatures(signatures.map(s => s.id === sig.id ? {...s, role: e.target.value} : s))} className="w-full text-center font-bold outline-none uppercase tracking-wide bg-transparent text-gray-900 placeholder-gray-400" placeholder="Chức vụ..." />
                  <div className="h-32"></div>
                  <input type="text" value={sig.name} onChange={e => setSignatures(signatures.map(s => s.id === sig.id ? {...s, name: e.target.value} : s))} className="w-full text-center font-bold outline-none bg-transparent text-gray-900 border-b border-gray-200 hover:border-gray-400 focus:border-gray-900 transition-colors placeholder-gray-400" placeholder="Ký và ghi rõ họ tên..." />
                  <button onClick={() => setSignatures(signatures.filter(s => s.id !== sig.id))} className="absolute -top-4 -right-6 text-red-500 opacity-0 group-hover:opacity-100 print:hidden hover:bg-red-50 p-2 rounded-full transition-colors"><X size={16}/></button>
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-6 print:hidden">
              <button onClick={() => setSignatures([...signatures, { id: Date.now().toString(), role: "Chức vụ mới", name: "" }])} className="p-3 bg-white rounded-full hover:bg-gray-50 border border-gray-300 border-dashed text-gray-500 transition-colors active:scale-95 shadow-sm"><Plus size={20} strokeWidth={2} /></button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}