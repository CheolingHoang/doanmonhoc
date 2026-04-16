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

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white"><Loader2 className="w-8 h-8 animate-spin mr-3" /> Đang tải dữ liệu báo giá...</div>;

  return (
    <div className="fixed inset-0 z-[100] bg-[#050505] overflow-y-auto pb-20 print:static print:h-auto print:overflow-visible print:bg-white print:p-0">
      
      {/* CSS CHUẨN HÓA IN NGANG */}
      <style>{`
        @media print {
          @page { 
            size: A4 landscape;
            margin: 10mm; 
          }
          html, body {
            background-color: white !important;
          }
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
            <ArrowLeft size={18} /> Hủy sửa
          </button>
          
          <div className="flex gap-3">
            <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-white text-black hover:bg-zinc-200 rounded-lg font-bold transition-all shadow-lg">
              <Printer size={18} /> In PDF
            </button>
            <button onClick={handleSave} disabled={isSaving} className="flex items-center gap-2 px-6 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-bold transition-all shadow-lg shadow-orange-600/20">
              {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Lưu thay đổi
            </button>
          </div>
        </div>
      </div>

      {/* TỜ GIẤY A4 */}
      <div id="print-area" className="pt-8 print:pt-0">
        <div className="max-w-[1150px] mx-auto bg-white text-black p-10 min-h-[790px] shadow-2xl print:shadow-none print:m-0 print:w-full print:p-0 text-[13px]">
          
          {/* HEADER TỜ A4 */}
          <div className="flex justify-between items-end border-b-2 border-gray-800 pb-3 mb-5">
            
            {/* LOGO: Dùng translate-y-[...] để kéo logo ép sát xuống đường kẻ */}
            {/* Nếu vẫn chưa sát, bạn tăng số 16px lên 20px, 30px... */}
            <div className="w-[220px] translate-y-[30px]">
              <img 
                src="/logo.png" 
                alt="Logo Công ty Hoàng Tín" 
                className="w-full h-auto object-contain object-left" 
              />
            </div>
            
            {/* KHỐI CHỮ BÊN PHẢI */}
            <div className="text-right max-w-[65%]">
              <h2 className="text-lg font-bold uppercase text-blue-900">CÔNG TY TNHH XÂY DỰNG THIẾT KẾ NỘI THẤT HOÀNG TÍN</h2>
              <p className="mt-1 text-xs"><strong>Địa chỉ:</strong> 51/3 Đường 36, P.Hiệp Bình Chánh, TP.Thủ Đức, TP.Hồ Chí Minh</p>
              <p className="text-xs"><strong>Điện thoại:</strong> 0909 575 171 - 0703 178 368 - <strong>MST:</strong> 0317500227</p>
              <div className="italic text-xs mt-1 flex justify-end gap-1 items-center">
                Ngày <input type="text" value={quoteInfo.date} onChange={e => setQuoteInfo({...quoteInfo, date: e.target.value})} className="outline-none border-b border-dashed border-gray-400 w-24 text-center font-medium bg-transparent" />
              </div>
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold uppercase mb-1 text-gray-900">
              Bảng Báo Giá Thi Công
            </h1>
          </div>

          {/* INFO */}
          <div className="space-y-2 mb-6">
            <div className="flex">
              <span className="w-24 font-bold">Dự án:</span>
              <input type="text" value={quoteInfo.projectName} onChange={e => setQuoteInfo({...quoteInfo, projectName: e.target.value})} className="flex-1 outline-none border-b border-dashed border-gray-400 font-bold text-blue-900 uppercase bg-transparent" placeholder="Nhập tên dự án..." />
            </div>
            <div className="flex">
              <span className="w-24 font-bold">Địa chỉ:</span>
              <input type="text" value={quoteInfo.location} onChange={e => setQuoteInfo({...quoteInfo, location: e.target.value})} className="flex-1 outline-none border-b border-dashed border-gray-400 bg-transparent" placeholder="Nhập địa chỉ dự án..." />
            </div>
          </div>

          {/* TABLE CHI TIẾT */}
          <table className="w-full border-collapse border border-gray-800 mb-4 align-top">
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <td rowSpan={2} className="border border-gray-800 p-2 w-10">STT</td>
                <td rowSpan={2} className="border border-gray-800 p-2">Hạng mục công việc</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-12">ĐVT</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-16">KL</td>
                <td colSpan={2} className="border border-gray-800 p-2 bg-blue-50/50">Đơn giá</td>
                <td colSpan={2} className="border border-gray-800 p-2 bg-emerald-50/50">Thành tiền</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-24 text-red-600 uppercase">Tổng</td>
                <td rowSpan={2} className="border border-gray-800 p-2 w-28">Ghi chú</td>
                <td rowSpan={2} className="print:hidden border-none w-6"></td>
              </tr>
              <tr className="bg-gray-100 font-bold text-center text-[12px]">
                <td className="border border-gray-800 p-1 w-20 bg-blue-50/50">Vật tư</td>
                <td className="border border-gray-800 p-1 w-20 bg-blue-50/50">Nhân công</td>
                <td className="border border-gray-800 p-1 w-24 bg-emerald-50/50">Vật tư</td>
                <td className="border border-gray-800 p-1 w-24 bg-emerald-50/50">Nhân công</td>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const rowTotal = (item.quantity * item.materialPrice) + (item.quantity * item.laborPrice);
                return (
                  <tr key={item.id} className="hover:bg-gray-50 group">
                    <td className="border border-gray-800 p-1 text-center">{index + 1}</td>
                    <td className="border border-gray-800 p-1">
                      <textarea rows={1} value={item.description} onInput={autoResize} onChange={e => handleItemChange(item.id, "description", e.target.value)} className="w-full outline-none resize-none overflow-hidden block bg-transparent" placeholder="..." />
                    </td>
                    <td className="border border-gray-800 p-1">
                      <input type="text" value={item.unit} onChange={e => handleItemChange(item.id, "unit", e.target.value)} className="w-full text-center outline-none bg-transparent" placeholder="-" />
                    </td>
                    <td className="border border-gray-800 p-1">
                      <input type="number" value={item.quantity || ""} onChange={e => handleItemChange(item.id, "quantity", Number(e.target.value))} className="w-full text-center outline-none font-bold bg-transparent" placeholder="0" />
                    </td>
                    <td className="border border-gray-800 p-1">
                      <input type="text" value={formatNumber(item.materialPrice)} onChange={e => handleMoneyInput(item.id, "materialPrice", e.target.value)} className="w-full text-right outline-none bg-transparent text-blue-900" placeholder="0" />
                    </td>
                    <td className="border border-gray-800 p-1">
                      <input type="text" value={formatNumber(item.laborPrice)} onChange={e => handleMoneyInput(item.id, "laborPrice", e.target.value)} className="w-full text-right outline-none bg-transparent text-blue-900" placeholder="0" />
                    </td>
                    <td className="border border-gray-800 p-1 text-right">{formatNumber(item.quantity * item.materialPrice)}</td>
                    <td className="border border-gray-800 p-1 text-right">{formatNumber(item.quantity * item.laborPrice)}</td>
                    <td className="border border-gray-800 p-1 text-right font-bold text-red-600 bg-red-50/30">
                      {formatNumber(rowTotal)}
                    </td>
                    <td className="border border-gray-800 p-1">
                      <textarea rows={1} value={item.note} onInput={autoResize} onChange={e => handleItemChange(item.id, "note", e.target.value)} className="w-full outline-none resize-none overflow-hidden text-[11px] bg-transparent" placeholder="..." />
                    </td>
                    <td className="print:hidden p-1 text-center">
                      <button onClick={() => setItems(items.filter(i => i.id !== item.id))} className="text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                );
              })}

              <tr className="font-bold bg-gray-50 text-gray-700">
                <td colSpan={6} className="border border-gray-800 p-2 text-right uppercase">Cộng:</td>
                <td className="border border-gray-800 p-2 text-right">{formatNumber(sumMaterial)}</td>
                <td className="border border-gray-800 p-2 text-right">{formatNumber(sumLabor)}</td>
                <td className="border border-gray-800 p-2 text-right text-red-600">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-gray-800 p-2"></td>
                <td className="print:hidden"></td>
              </tr>

              <tr className="font-bold bg-blue-50 text-blue-900 text-[14px]">
                <td colSpan={6} className="border border-gray-800 p-2 text-right uppercase">Tổng giá trị trước thuế:</td>
                <td colSpan={3} className="border border-gray-800 p-2 text-center text-lg">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-gray-800 p-2"></td>
                <td className="print:hidden"></td>
              </tr>

              {enableVat && (
                <tr className="font-bold bg-gray-50 text-gray-800">
                  <td colSpan={6} className="border border-gray-800 p-2 text-right uppercase">Thuế VAT ({vatRate}%):</td>
                  <td colSpan={3} className="border border-gray-800 p-2 text-center">{formatNumber(vatAmount)}</td>
                  <td className="border border-gray-800 p-2"></td>
                  <td className="print:hidden"></td>
                </tr>
              )}

              {enableVat && (
                <tr className="font-bold bg-gray-100 text-red-700 text-[14px]">
                  <td colSpan={6} className="border border-gray-800 p-3 text-right uppercase">Tổng giá trị sau thuế:</td>
                  <td colSpan={3} className="border border-gray-800 p-3 text-center text-xl">{formatNumber(totalAfterTax)}</td>
                  <td className="border border-gray-800 p-3"></td>
                  <td className="print:hidden"></td>
                </tr>
              )}
            </tbody>
          </table>

          {/* CONTROLS */}
          <div className="flex flex-wrap gap-4 mt-4 print:hidden items-center p-4 bg-gray-50 border border-dashed border-gray-300 rounded-lg">
            <button onClick={() => setItems([...items, { id: Date.now().toString(), description: "", unit: "", quantity: 1, materialPrice: 0, laborPrice: 0, note: "" }])} className="flex items-center gap-2 text-indigo-600 font-bold border border-indigo-600 px-4 py-2 rounded-lg hover:bg-indigo-50 transition-all bg-white">
              <Plus size={16} /> Thêm hạng mục
            </button>
            <div className="w-px h-8 bg-gray-300"></div>
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-gray-300 shadow-sm">
              <input type="checkbox" checked={enableVat} onChange={e => setEnableVat(e.target.checked)} id="vat" className="w-4 h-4 cursor-pointer" />
              <label htmlFor="vat" className="text-sm font-bold cursor-pointer text-gray-700">Áp dụng thuế VAT</label>
              {enableVat && (
                <div className="flex items-center gap-1">
                  <input type="number" value={vatRate} onChange={e => setVatRate(Number(e.target.value))} className="w-14 border border-gray-300 rounded px-1 py-1 text-center outline-none focus:border-indigo-500 font-bold text-indigo-600" />
                  <span className="font-bold">%</span>
                </div>
              )}
            </div>
          </div>

          {/* CHỮ KÝ */}
          <div className="relative mt-12 mb-10">
            <div className={`flex flex-wrap items-start text-center px-8 ${signatures.length === 1 ? "justify-end" : "justify-between"}`}>
              {signatures.map(sig => (
                <div key={sig.id} className="w-56 mb-8 group relative">
                  <input type="text" value={sig.role} onChange={e => setSignatures(signatures.map(s => s.id === sig.id ? {...s, role: e.target.value} : s))} className="w-full text-center font-bold outline-none uppercase bg-transparent text-gray-900" placeholder="Chức vụ..." />
                  <div className="h-24"></div>
                  <input type="text" value={sig.name} onChange={e => setSignatures(signatures.map(s => s.id === sig.id ? {...s, name: e.target.value} : s))} className="w-full text-center font-bold outline-none bg-transparent text-gray-900" placeholder="Ký và ghi rõ họ tên..." />
                  <button onClick={() => setSignatures(signatures.filter(s => s.id !== sig.id))} className="absolute -top-2 -right-4 text-red-400 opacity-0 group-hover:opacity-100 print:hidden hover:text-red-600"><X size={16}/></button>
                </div>
              ))}
            </div>

            <div className="flex justify-center mt-2 print:hidden">
              <button onClick={() => setSignatures([...signatures, { id: Date.now().toString(), role: "Chức vụ mới", name: "" }])} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 border border-gray-300 border-dashed text-gray-500 hover:text-indigo-600 transition-colors">
                <Plus size={18}/>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}