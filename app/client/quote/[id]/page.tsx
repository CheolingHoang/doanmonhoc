"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { useParams } from "next/navigation";
import { Printer, Loader2, Send, ToggleRight, ToggleLeft, Check, AlertCircle, RefreshCcw, Lock, X } from "lucide-react";

export default function ClientQuotePage() {
  const { id } = useParams();
  
  const [originalQuote, setOriginalQuote] = useState<any>(null);
  
  const [editedItems, setEditedItems] = useState<any[]>([]);
  const [enableVat, setEnableVat] = useState(false);
  const [vatRate, setVatRate] = useState(10);
  
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{isOpen: boolean, action: 'RESET' | 'RESTORE'} | null>(null);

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
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          setOriginalQuote(data);
          
          if (data.status === "APPROVED") {
            const savedDraft = localStorage.getItem(`draft_quote_${id}`);
            if (savedDraft) {
              setConfirmDialog({ isOpen: true, action: 'RESTORE' });
            } else {
              setEditedItems(JSON.parse(JSON.stringify(data.items || [])));
              setEnableVat(data.tax?.enableVat ?? data.enableVat ?? false);
            }
            setVatRate(data.tax?.vatRate ?? data.vatRate ?? 10);
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchQuote();
  }, [id]);

  useEffect(() => {
    if (!loading && hasUnsavedChanges && originalQuote?.status === "APPROVED") {
      const draft = { items: editedItems, enableVat };
      localStorage.setItem(`draft_quote_${id}`, JSON.stringify(draft));
    }
  }, [editedItems, enableVat, hasUnsavedChanges, id, loading, originalQuote]);

  const handleRestoreDraft = (restore: boolean) => {
    if (restore) {
      const draft = JSON.parse(localStorage.getItem(`draft_quote_${id}`) || "{}");
      setEditedItems(draft.items);
      setEnableVat(draft.enableVat);
      setHasUnsavedChanges(true);
    } else {
      setEditedItems(JSON.parse(JSON.stringify(originalQuote.items || [])));
      setEnableVat(originalQuote.tax?.enableVat ?? originalQuote.enableVat ?? false);
      localStorage.removeItem(`draft_quote_${id}`);
    }
    setConfirmDialog(null);
  };

  const handleItemChange = (itemId: string, field: string, value: any) => {
    setHasUnsavedChanges(true);
    setEditedItems(prev => 
      prev.map(item => item.id === itemId ? { ...item, [field]: value, isModified: true } : item)
    );
  };

  const handleMoneyInput = (itemId: string, field: string, val: string) => {
    const numericValue = Number(val.replace(/\D/g, ""));
    handleItemChange(itemId, field, numericValue);
  };

  const autoResize = (e: any) => {
    e.target.style.height = "inherit";
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  const formatNumber = (num: number) => {
    if (!num || num === 0) return "0";
    return new Intl.NumberFormat("vi-VN").format(num);
  };

  let sumMaterial = 0; let sumLabor = 0;
  editedItems.forEach(item => {
    sumMaterial += (item.quantity * item.materialPrice);
    sumLabor += (item.quantity * item.laborPrice);
  });
  const totalBeforeTax = sumMaterial + sumLabor;
  const vatAmount = enableVat ? (totalBeforeTax * vatRate) / 100 : 0;
  const totalAfterTax = totalBeforeTax + vatAmount;

  const handleSendRequest = async () => {
    setIsSending(true);
    
    try {
      const clientName = originalQuote.clientName || originalQuote.quoteInfo?.projectName || "Khách hàng ẩn danh";
      await addDoc(collection(db, "approvals"), {
        type: "QUOTE_CLIENT_EDIT",
        title: "Khách hàng đề xuất điều chỉnh",
        message: `Khách hàng từ báo giá "${clientName}" vừa gửi yêu cầu sửa đổi số liệu vật tư/nhân công.`,
        referenceId: id,
        status: "PENDING",
        senderName: "Đối tác/Khách hàng",
        createdAt: serverTimestamp()
      });

      showToast("Gửi yêu cầu chỉnh sửa thành công!");
      setHasUnsavedChanges(false);
      localStorage.removeItem(`draft_quote_${id}`);
    } catch (error) {
      showToast("Có lỗi xảy ra khi gửi yêu cầu.", "error");
    } finally {
      setIsSending(false);
    }
  };

  const handleResetConfirm = () => {
    setEditedItems(JSON.parse(JSON.stringify(originalQuote.items || [])));
    setEnableVat(originalQuote.tax?.enableVat ?? originalQuote.enableVat ?? false);
    setHasUnsavedChanges(false);
    localStorage.removeItem(`draft_quote_${id}`);
    setConfirmDialog(null);
    showToast("Đã khôi phục dữ liệu gốc!");
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-[#F3F0EE]">
      <div className="bg-white px-8 py-6 rounded-[24px] shadow-sm flex items-center gap-3 text-[#141413] font-bold tracking-tight">
        <Loader2 className="w-6 h-6 animate-spin text-[#CF4500]" /> Đang tải tài liệu...
      </div>
    </div>
  );

  if (!originalQuote) return (
    <div className="flex h-screen items-center justify-center bg-[#F3F0EE]">
      <div className="bg-white px-8 py-6 rounded-[24px] shadow-sm flex items-center gap-3 text-red-600 font-bold">
        <AlertCircle className="w-6 h-6" /> Không tìm thấy tài liệu này. Liên kết có thể đã hỏng.
      </div>
    </div>
  );

  if (originalQuote.status !== "APPROVED") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F3F0EE] p-6 font-sans">
        <div className="bg-white p-10 rounded-[32px] shadow-sm border border-[#141413]/5 text-center max-w-md animate-in zoom-in-95 duration-300">
          <div className="w-20 h-20 bg-red-50 rounded-[20px] flex items-center justify-center mx-auto mb-6">
            <Lock className="w-10 h-10 text-red-600 stroke-[2]" />
          </div>
          <h2 className="text-[24px] font-bold text-[#141413] tracking-tight mb-3">Tài liệu bị khóa</h2>
          <p className="text-[#696969] text-[15px] font-medium">
            Bảng báo giá này hiện chưa được Ban Giám Đốc phê duyệt hoặc đang chờ điều chỉnh. Vui lòng quay lại sau.
          </p>
        </div>
      </div>
    );
  }

  const projectName = originalQuote.quoteInfo?.projectName ?? originalQuote.projectName ?? "";
  const location = originalQuote.quoteInfo?.location ?? originalQuote.location ?? "";
  const date = originalQuote.quoteInfo?.date ?? originalQuote.date ?? new Date(originalQuote.createdAt).toLocaleDateString("vi-VN");
  const signatures = originalQuote.signatures || [];

  return (
    <div className="min-h-screen bg-[#F3F0EE] pb-24 font-sans text-[#141413] selection:bg-rose-200">
      
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-in slide-in-from-top-5 fade-in duration-300 print-hide">
          <div className="bg-white px-5 py-3.5 rounded-[16px] shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-[#141413]/5 flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${toast.type === 'success' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
               {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
            </div>
            <p className="text-[#141413] font-bold tracking-tight text-[14px]">{toast.message}</p>
          </div>
        </div>
      )}

      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#141413]/20 backdrop-blur-sm" onClick={() => setConfirmDialog(null)}></div>
          <div className="relative bg-white/90 backdrop-blur-xl rounded-[24px] w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 border border-white p-6 text-center">
            
            {confirmDialog.action === 'RESTORE' ? (
              <>
                <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4 shadow-sm border border-white">
                  <RefreshCcw size={32} />
                </div>
                <h3 className="font-bold text-[20px] tracking-tight mb-2">Khôi phục bản nháp</h3>
                <p className="text-[#696969] text-[14px] font-medium mb-6">Bạn có dữ liệu đang chỉnh sửa dang dở trước đó. Tiếp tục chỉnh sửa?</p>
                <div className="flex gap-3">
                  <button onClick={() => handleRestoreDraft(false)} className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-[#141413] font-bold rounded-[14px] transition-colors">Bỏ qua</button>
                  <button onClick={() => handleRestoreDraft(true)} className="flex-1 px-4 py-3 text-white font-bold bg-[#141413] hover:bg-[#262627] rounded-[14px] transition-colors">Khôi phục</button>
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 shadow-sm border border-white">
                  <AlertCircle size={32} />
                </div>
                <h3 className="font-bold text-[20px] tracking-tight mb-2">Hủy chỉnh sửa</h3>
                <p className="text-[#696969] text-[14px] font-medium mb-6">Mọi thay đổi của bạn sẽ bị xóa. Bạn có chắc chắn muốn quay về bản gốc?</p>
                <div className="flex gap-3">
                  <button onClick={() => setConfirmDialog(null)} className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-[#141413] font-bold rounded-[14px] transition-colors">Hủy</button>
                  <button onClick={handleResetConfirm} className="flex-1 px-4 py-3 text-white font-bold bg-red-600 hover:bg-red-700 rounded-[14px] transition-colors">Đồng ý</button>
                </div>
              </>
            )}

          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4 landscape; margin: 10mm; }
          body { background: white; }
          .print-hide { display: none !important; }
          .modified-cell { background-color: transparent !important; color: black !important; }
          input, textarea { border: none !important; background: transparent !important; color: black !important; resize: none; overflow: hidden; }
        }
      ` }} />

      <div className="sticky top-0 z-50 bg-[#F3F0EE]/90 backdrop-blur-xl border-b border-[#141413]/5 px-4 sm:px-8 py-4 print-hide shadow-sm transition-all">
        <div className="max-w-[1200px] mx-auto flex flex-wrap justify-between items-center gap-4">
          
          <div>
            <h1 className="text-[20px] font-bold text-[#141413] tracking-tight">Báo giá: <span className="text-[#CF4500]">{projectName}</span></h1>
            {hasUnsavedChanges && <p className="text-rose-600 text-[12px] font-medium animate-pulse mt-0.5">Bạn đang có thay đổi chưa gửi!</p>}
          </div>

          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => { setEnableVat(!enableVat); setHasUnsavedChanges(true); }} 
              className={`flex items-center gap-2 px-5 py-2.5 rounded-[16px] font-bold transition-all text-[14px] border ${enableVat ? 'bg-[#141413] border-[#141413] text-white shadow-md' : 'bg-white border-[#141413]/10 text-[#696969] hover:bg-gray-50'}`}
            >
              {enableVat ? <ToggleRight size={20} strokeWidth={2} /> : <ToggleLeft size={20} strokeWidth={2} />} 
              {enableVat ? `ĐÃ BẬT VAT (${vatRate}%)` : "ĐÃ TẮT VAT"}
            </button>

            {hasUnsavedChanges && (
              <button onClick={() => setConfirmDialog({ isOpen: true, action: 'RESET' })} className="flex items-center gap-2 bg-white text-gray-600 border border-gray-200 px-5 py-2.5 rounded-[16px] font-bold hover:bg-gray-50 transition-colors active:scale-95 text-[14px] shadow-sm">
                <RefreshCcw size={16} /> Hủy sửa
              </button>
            )}

            <button onClick={() => window.print()} className="flex items-center gap-2 bg-white text-[#141413] border border-[#141413]/10 px-5 py-2.5 rounded-[16px] font-bold hover:bg-gray-50 transition-colors active:scale-95 text-[14px] shadow-sm">
              <Printer size={18} /> Tải PDF
            </button>

            <button 
              onClick={handleSendRequest} 
              disabled={isSending || !hasUnsavedChanges} 
              className="flex items-center gap-2 bg-[#CF4500] hover:bg-[#b03a00] disabled:bg-gray-300 disabled:text-gray-500 text-white px-6 py-2.5 rounded-[16px] font-bold transition-all active:scale-95 text-[14px] shadow-md"
            >
              {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send size={18} />}
              Gửi đề xuất
            </button>
          </div>
        </div>
      </div>

      <div className="relative z-10 pt-8 print:pt-0">
        <div className="max-w-[1200px] mx-auto bg-white text-[#141413] p-12 min-h-[842px] shadow-[0_24px_48px_rgba(0,0,0,0.06)] rounded-[24px] border border-[#141413]/5 print:shadow-none print:rounded-none print:border-none print:m-0 print:w-full print:p-0">
          
          <div className="flex justify-between items-center border-b border-[#141413]/10 pb-6 mb-8">
            <div className="w-[200px] translate-y-4"><img src="/logo.png" alt="Logo" className="w-full h-auto object-contain object-left" /></div>
            <div className="text-right">
              <h2 className="text-[18px] font-bold uppercase text-[#141413]">CÔNG TY TNHH XÂY DỰNG HOÀNG TÍN</h2>
              <p className="mt-1 text-[13px] text-[#696969]">51/3 Đường 36, P.Hiệp Bình Chánh, TP.Thủ Đức, TP.Hồ Chí Minh</p>
              <p className="text-[13px] text-[#696969]">Điện thoại: 0909 575 171 - MST: 0317500227</p>
              <p className="text-[13px] mt-2 text-[#696969]">Ngày {date}</p>
            </div>
          </div>

          <div className="text-center mb-10"><h1 className="text-[28px] font-bold uppercase tracking-[0.04em] text-[#141413]">Bảng Báo Giá Chi Tiết</h1></div>

          <div className="space-y-4 mb-10">
            <div className="flex items-center text-[16px]"><span className="w-28 font-bold text-[#696969]">Dự án:</span><span className="flex-1 border-b border-[#141413]/10 font-bold text-[#141413] uppercase pb-1">{projectName}</span></div>
            <div className="flex items-center text-[16px]"><span className="w-28 font-bold text-[#696969]">Địa chỉ:</span><span className="flex-1 border-b border-[#141413]/10 text-[#141413] pb-1">{location || "..."}</span></div>
          </div>

          <div className="print-hide mb-4 flex items-center gap-2 text-rose-600 bg-rose-50 px-4 py-2 rounded-[12px] font-medium text-[13px] border border-rose-100">
            <AlertCircle size={16} /> Nhấp trực tiếp vào Số lượng, Đơn giá hoặc Ghi chú để đề xuất chỉnh sửa.
          </div>

          <table className="w-full border-collapse border border-[#141413] mb-8 text-[14px]">
            <thead>
              <tr className="bg-[#F3F0EE] font-bold text-center text-[#141413]">
                <td rowSpan={2} className="border border-[#141413] p-2 w-10">STT</td>
                <td rowSpan={2} className="border border-[#141413] p-2">Hạng mục công việc</td>
                <td rowSpan={2} className="border border-[#141413] p-2 w-14">ĐVT</td>
                <td rowSpan={2} className="border border-[#141413] p-2 w-16">KL</td>
                <td colSpan={2} className="border border-[#141413] p-2 bg-[#FCFBFA]">Đơn giá</td>
                <td colSpan={2} className="border border-[#141413] p-2 bg-[#FCFBFA]">Thành tiền</td>
                <td rowSpan={2} className="border border-[#141413] p-2 w-28 font-bold uppercase">Tổng</td>
                <td rowSpan={2} className="border border-[#141413] p-2 w-32">Ghi chú</td>
              </tr>
              <tr className="bg-[#F3F0EE] font-bold text-center text-[12px] text-[#696969]">
                <td className="border border-[#141413] p-1.5 w-24 bg-[#FCFBFA]">Vật tư</td><td className="border border-[#141413] p-1.5 w-24 bg-[#FCFBFA]">Nhân công</td>
                <td className="border border-[#141413] p-1.5 w-28 bg-[#FCFBFA]">Vật tư</td><td className="border border-[#141413] p-1.5 w-28 bg-[#FCFBFA]">Nhân công</td>
              </tr>
            </thead>
            <tbody>
              {editedItems.map((item: any, index: number) => {
                const rowTotal = (item.quantity * item.materialPrice) + (item.quantity * item.laborPrice);
                const origItem = originalQuote?.items?.find((i:any) => i.id === item.id) || {};
                
                return (
                  <tr key={item.id || index} className="hover:bg-[#FCFBFA] transition-colors">
                    <td className="border border-[#141413] p-3 text-center text-[#696969]">{index + 1}</td>
                    <td className="border border-[#141413] p-3 whitespace-pre-wrap text-[#141413] font-medium">{item.description}</td>
                    <td className="border border-[#141413] p-3 text-center text-[#141413]">{item.unit}</td>
                    
                    <td className={`border border-[#141413] p-1 ${item.quantity !== origItem.quantity ? 'bg-rose-50/80 modified-cell' : ''}`}>
                      <input type="number" value={item.quantity || ""} onChange={e => handleItemChange(item.id, "quantity", Number(e.target.value))} className={`w-full text-center outline-none font-bold bg-transparent focus:bg-white p-2 ${item.quantity !== origItem.quantity ? 'text-rose-700' : 'text-[#141413]'}`} placeholder="0" />
                    </td>
                    
                    <td className={`border border-[#141413] p-1 ${item.materialPrice !== origItem.materialPrice ? 'bg-rose-50/80 modified-cell' : ''}`}>
                      <input type="text" value={formatNumber(item.materialPrice)} onChange={e => handleMoneyInput(item.id, "materialPrice", e.target.value)} className={`w-full text-right outline-none bg-transparent focus:bg-white p-2 font-medium ${item.materialPrice !== origItem.materialPrice ? 'text-rose-700' : 'text-[#141413]'}`} placeholder="0" />
                    </td>

                    <td className={`border border-[#141413] p-1 ${item.laborPrice !== origItem.laborPrice ? 'bg-rose-50/80 modified-cell' : ''}`}>
                      <input type="text" value={formatNumber(item.laborPrice)} onChange={e => handleMoneyInput(item.id, "laborPrice", e.target.value)} className={`w-full text-right outline-none bg-transparent focus:bg-white p-2 font-medium ${item.laborPrice !== origItem.laborPrice ? 'text-rose-700' : 'text-[#141413]'}`} placeholder="0" />
                    </td>

                    <td className="border border-[#141413] p-3 text-right text-[#696969]">{formatNumber(item.quantity * item.materialPrice)}</td>
                    <td className="border border-[#141413] p-3 text-right text-[#696969]">{formatNumber(item.quantity * item.laborPrice)}</td>
                    <td className="border border-[#141413] p-3 text-right font-bold text-[#141413] bg-[#F3F0EE]/30">{formatNumber(rowTotal)}</td>
                    
                    <td className={`border border-[#141413] p-1 ${item.note !== origItem.note ? 'bg-rose-50/80 modified-cell' : ''}`}>
                      <textarea rows={1} value={item.note} onInput={autoResize} onChange={e => handleItemChange(item.id, "note", e.target.value)} className={`w-full outline-none resize-none overflow-hidden p-2 text-[12px] bg-transparent focus:bg-white italic ${item.note !== origItem.note ? 'text-rose-700' : 'text-[#696969]'}`} placeholder="Ghi chú yêu cầu..." />
                    </td>
                  </tr>
                );
              })}
              
              <tr className="font-bold bg-[#F3F0EE] text-[#141413]">
                <td colSpan={6} className="border border-[#141413] p-4 text-right uppercase tracking-[0.04em]">Cộng:</td>
                <td className="border border-[#141413] p-4 text-right">{formatNumber(sumMaterial)}</td>
                <td className="border border-[#141413] p-4 text-right">{formatNumber(sumLabor)}</td>
                <td className="border border-[#141413] p-4 text-right font-bold text-[#CF4500]">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-[#141413] p-4"></td>
              </tr>
              <tr className="font-bold bg-[#FCFBFA] text-[#141413] text-[16px]">
                <td colSpan={6} className="border border-[#141413] p-4 text-right uppercase tracking-[0.04em]">Tổng giá trị trước thuế:</td>
                <td colSpan={3} className="border border-[#141413] p-4 text-center text-[20px]">{formatNumber(totalBeforeTax)}</td>
                <td className="border border-[#141413] p-4"></td>
              </tr>
              {enableVat && (
                <tr className="font-bold bg-[#F3F0EE] text-[#141413]">
                  <td colSpan={6} className="border border-[#141413] p-4 text-right uppercase tracking-[0.04em]">Thuế VAT ({vatRate}%):</td>
                  <td colSpan={3} className="border border-[#141413] p-4 text-center">{formatNumber(vatAmount)}</td>
                  <td className="border border-[#141413] p-4"></td>
                </tr>
              )}
              {enableVat && (
                <tr className="font-bold bg-[#FCFBFA] text-[#141413] text-[16px]">
                  <td colSpan={6} className="border border-[#141413] p-4 text-right uppercase tracking-[0.04em]">Tổng giá trị sau thuế:</td>
                  <td colSpan={3} className="border border-[#141413] p-4 text-center text-[20px] tracking-[-0.02em] text-[#CF4500]">{formatNumber(totalAfterTax)}</td>
                  <td className="border border-[#141413] p-4"></td>
                </tr>
              )}
            </tbody>
          </table>

          {signatures.length > 0 && (
            <div className={`flex flex-wrap items-start text-center px-12 mt-20 mb-12 ${signatures.length === 1 ? "justify-end" : "justify-between"}`}>
              {signatures.map((sig: any, index: number) => (
                <div key={sig.id || index} className="w-64 mb-8">
                  <div className="font-bold uppercase text-[#141413] tracking-[0.04em]">{sig.role}</div>
                  <div className="h-32"></div>
                  <div className="font-bold text-[#141413] inline-block px-6 pb-2 border-b border-[#141413]/10">{sig.name}</div>
                </div>
              ))}
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
}