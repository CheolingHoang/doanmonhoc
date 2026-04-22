"use client";

import { useState, useEffect } from "react";
import { 
  Search, Plus, User, Phone, Mail, MapPin, 
  X, Briefcase, Loader2, Check
} from "lucide-react";
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [userRole, setUserRole] = useState("ENGINEER");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalMode, setModalMode] = useState<"CREATE" | "EDIT">("CREATE");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  
  const [customerProjects, setCustomerProjects] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: "", phone: "", email: "", address: "", note: ""
  });

  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const roleCookie = document.cookie.split('; ').find(row => row.startsWith('userRole='));
    if (roleCookie) setUserRole(roleCookie.split('=')[1]);

    const unsub = onSnapshot(collection(db, "customers"), (snap) => {
      setCustomers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (modalMode === "EDIT" && selectedCustomer?.id) {
      const q = query(collection(db, "projects"), where("clientId", "==", selectedCustomer.id));
      const unsub = onSnapshot(q, (snap) => {
        setCustomerProjects(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => unsub();
    }
  }, [selectedCustomer, modalMode]);

  const openCreate = () => {
    setModalMode("CREATE");
    setFormData({ name: "", phone: "", email: "", address: "", note: "" });
    setIsModalOpen(true);
  };

  const openEdit = (customer: any) => {
    setModalMode("EDIT");
    setSelectedCustomer(customer);
    setFormData({ 
      name: customer.name || "", phone: customer.phone || "", 
      email: customer.email || "", address: customer.address || "", note: customer.note || "" 
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (modalMode === "CREATE") {
        await addDoc(collection(db, "customers"), {
          ...formData, createdAt: serverTimestamp(), createdByRole: userRole
        });
        showToast("Thêm khách hàng thành công!");
      } else if (modalMode === "EDIT") {
        await updateDoc(doc(db, "customers", selectedCustomer.id), {
          ...formData, updatedAt: serverTimestamp()
        });
        showToast("Cập nhật thông tin thành công!");
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Lỗi:", error);
      showToast("Có lỗi xảy ra, vui lòng thử lại!", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone?.includes(searchTerm)
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 font-sans text-gray-900 selection:bg-orange-100 selection:text-orange-900 relative">
      
      {toast && (
        <div className="fixed top-6 right-6 z-[200] animate-in slide-in-from-top-5 fade-in duration-300">
          <div className="bg-white px-4 py-3 rounded-xl shadow-lg border border-gray-100 flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
               {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
            </div>
            <p className="text-gray-800 font-medium text-sm">{toast.message}</p>
          </div>
        </div>
      )}

      <div className="max-w-[1100px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight leading-none">Khách hàng</h1>
            <p className="text-gray-500 mt-1.5 font-medium text-sm">Quản lý cơ sở dữ liệu đối tác & chủ đầu tư.</p>
          </div>
          
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-[280px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4.5 h-4.5" />
              <input 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                placeholder="Tìm tên, số điện thoại..." 
                className="w-full bg-white rounded-lg py-2.5 pl-10 pr-4 outline-none border border-gray-200 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 placeholder:text-gray-400 transition-all font-medium shadow-sm" 
              />
            </div>
            <button 
              onClick={openCreate} 
              className="flex items-center justify-center gap-2 bg-orange-500 text-white px-5 py-2.5 rounded-lg font-medium tracking-tight transition-all active:scale-95 text-sm shadow-sm shadow-orange-500/20 hover:bg-orange-600"
            >
              <Plus size={18} strokeWidth={2.5} /> Thêm Khách Hàng
            </button>
          </div>
        </div>

        <div>
          {filteredCustomers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomers.map((customer) => (
                <div 
                  key={customer.id} 
                  onClick={() => openEdit(customer)} 
                  className="bg-white p-4 rounded-xl cursor-pointer group hover:shadow-md transition-all border border-gray-100 flex flex-col justify-center"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 group-hover:bg-orange-500 group-hover:text-white transition-colors shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col flex-1 overflow-hidden">
                      <h3 className="text-gray-900 font-semibold text-base leading-tight mb-1 truncate">{customer.name}</h3>
                      <div className="flex items-center gap-2 text-sm text-gray-500 font-medium">
                        <span className="flex items-center gap-1.5">
                          <Phone size={14} className="text-orange-500" /> 
                          {customer.phone || "Chưa cập nhật"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
              <User className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium text-sm">Không tìm thấy khách hàng nào.</p>
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-200" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-[540px] bg-white shadow-xl rounded-2xl flex flex-col animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-hidden border border-gray-100">
            <div className="px-6 py-5 flex justify-between items-center shrink-0 border-b border-gray-100">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500 tracking-wider uppercase mb-1">
                  <span className="text-orange-500 text-sm leading-none">&bull;</span> HỒ SƠ
                </div>
                <h2 className="text-xl font-bold text-gray-900 tracking-tight leading-none">
                  {modalMode === "CREATE" ? "Thêm khách hàng" : "Thông tin chi tiết"}
                </h2>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 hide-scrollbar bg-gray-50/50">
              <form id="customerForm" onSubmit={handleSave} className="space-y-4">
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="flex items-center px-4 py-3.5 border-b border-gray-100 focus-within:bg-orange-50/30 transition-colors">
                    <User className="w-4.5 h-4.5 text-gray-400 mr-3 shrink-0" />
                    <input 
                      required type="text" placeholder="Họ và tên / Công ty" 
                      value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} 
                      className="flex-1 bg-transparent outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400" 
                    />
                  </div>
                  <div className="flex items-center px-4 py-3.5 border-b border-gray-100 focus-within:bg-orange-50/30 transition-colors">
                    <Phone className="w-4.5 h-4.5 text-gray-400 mr-3 shrink-0" />
                    <input 
                      required type="text" placeholder="Số điện thoại" 
                      value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} 
                      className="flex-1 bg-transparent outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400" 
                    />
                  </div>
                  <div className="flex items-center px-4 py-3.5 border-b border-gray-100 focus-within:bg-orange-50/30 transition-colors">
                    <Mail className="w-4.5 h-4.5 text-gray-400 mr-3 shrink-0" />
                    <input 
                      type="email" placeholder="Email (Tùy chọn)" 
                      value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} 
                      className="flex-1 bg-transparent outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400" 
                    />
                  </div>
                  <div className="flex items-start px-4 py-3.5 focus-within:bg-orange-50/30 transition-colors">
                    <MapPin className="w-4.5 h-4.5 text-gray-400 mr-3 mt-0.5 shrink-0" />
                    <textarea 
                      rows={2} placeholder="Địa chỉ liên hệ..." 
                      value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} 
                      className="flex-1 bg-transparent outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400 resize-none leading-relaxed" 
                    />
                  </div>
                </div>
              </form>

              {modalMode === "EDIT" && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500 tracking-wider uppercase mb-3">
                    <span className="text-orange-500 text-sm leading-none">&bull;</span> Dự án đang thực hiện
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    {customerProjects.length > 0 ? (
                      <div className="divide-y divide-gray-100">
                        {customerProjects.map(project => (
                          <div key={project.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                            <div className="flex items-center gap-3.5">
                              <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500 border border-gray-100">
                                <Briefcase size={18} />
                              </div>
                              <div>
                                <p className="font-semibold text-sm text-gray-900 tracking-tight">{project.name}</p>
                                <p className="text-xs font-medium text-gray-500 mt-0.5">{project.code} • {project.status}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center text-sm text-gray-500 font-medium">
                        Khách hàng này chưa có dự án nào.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            
            <div className="px-6 py-4 shrink-0 flex gap-3 bg-white border-t border-gray-100">
              <button 
                type="button" 
                onClick={() => setIsModalOpen(false)} 
                className="flex-1 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 py-2.5 rounded-lg font-medium text-sm transition-colors active:scale-95"
              >
                Hủy
              </button>
              <button 
                type="submit" 
                form="customerForm" 
                disabled={isSubmitting} 
                className="flex-[2] bg-orange-500 hover:bg-orange-600 disabled:opacity-70 text-white py-2.5 rounded-lg font-medium text-sm transition-colors active:scale-95 flex items-center justify-center gap-2 shadow-sm shadow-orange-500/20"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />} 
                {modalMode === "CREATE" ? "Lưu Hồ Sơ" : "Cập Nhật"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}