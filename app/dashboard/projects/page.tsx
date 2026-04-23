"use client";

import { useState, useEffect } from "react";
import { 
  Plus, Search, FolderOpen, 
  Trash2, AlertTriangle, X, MapPin, Clock, User, Briefcase 
} from "lucide-react";
import { collection, onSnapshot, deleteDoc, doc, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import Link from "next/link";

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  DRAFT: { label: "Bản nháp", color: "bg-gray-100 text-gray-600 border-gray-200" },
  QUOTING: { label: "Đang báo giá", color: "bg-orange-50 text-orange-600 border-orange-100" },
  PENDING_APPROVAL: { label: "Chờ duyệt", color: "bg-yellow-50 text-yellow-600 border-yellow-100" },
  IN_PROGRESS: { label: "Đang thi công", color: "bg-blue-50 text-blue-600 border-blue-100" },
  COMPLETED: { label: "Đã nghiệm thu", color: "bg-emerald-50 text-emerald-600 border-emerald-100" },
  CANCELLED: { label: "Đã hủy", color: "bg-red-50 text-red-600 border-red-100" },
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    code: "", name: "", address: "", clientId: "", clientName: ""
  });

  useEffect(() => {
    const unsubProjects = onSnapshot(collection(db, "projects"), (snapshot) => {
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as any));

      data.sort((a: any, b: any) => {
        const getMillis = (dateVal: any) => {
          if (!dateVal) return 0;
          if (typeof dateVal.toMillis === 'function') return dateVal.toMillis();
          if (dateVal.seconds) return dateVal.seconds * 1000;
          return new Date(dateVal).getTime() || 0;
        };
        return getMillis(b.createdAt) - getMillis(a.createdAt);
      });

      setProjects(data);
    });

    const unsubCustomers = onSnapshot(collection(db, "customers"), (snapshot) => {
      setCustomers(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });

    return () => { 
      unsubProjects(); 
      unsubCustomers(); 
    };
  }, []);

  const confirmDelete = (project: any) => {
    setProjectToDelete(project);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!projectToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, "projects", projectToDelete.id));
      setIsDeleteModalOpen(false);
      setProjectToDelete(null);
    } catch (error) {
      console.error("Lỗi xóa:", error);
      alert("Có lỗi xảy ra khi xóa dự án!");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCustomerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    const selectedCustomer = customers.find(c => c.id === selectedId);
    setFormData({
      ...formData,
      clientId: selectedId,
      clientName: selectedCustomer ? selectedCustomer.name : ""
    });
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientId) return alert("Vui lòng chọn khách hàng!");
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, "projects"), {
        code: formData.code.toUpperCase(), 
        name: formData.name, 
        address: formData.address,
        clientId: formData.clientId, 
        clientName: formData.clientName,
        status: "DRAFT", 
        createdAt: serverTimestamp(),
      });
      setIsCreateOpen(false); 
      setFormData({ code: "", name: "", address: "", clientId: "", clientName: "" }); 
    } catch (error) {
      console.error("Lỗi tạo:", error);
      alert("Lỗi khi tạo dự án!");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredProjects = projects.filter(p => 
    p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 font-sans text-gray-900 selection:bg-orange-100 selection:text-orange-900">
      
      <div className="max-w-[1100px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight leading-none">Quản lý Dự án</h1>
            <p className="text-gray-500 mt-1.5 font-medium text-sm">Theo dõi và quản lý toàn bộ hồ sơ thi công.</p>
          </div>
          
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-[280px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4.5 h-4.5" />
              <input 
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} 
                placeholder="Tìm tên hoặc mã dự án..." 
                className="w-full bg-white rounded-lg py-2.5 pl-10 pr-4 outline-none border border-gray-200 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 placeholder:text-gray-400 transition-all font-medium shadow-sm" 
              />
            </div>
            <button 
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center justify-center gap-2 bg-orange-500 text-white px-5 py-2.5 rounded-lg font-medium tracking-tight transition-all active:scale-95 text-sm shadow-sm shadow-orange-500/20 hover:bg-orange-600"
            >
              <Plus size={18} strokeWidth={2.5} /> Tạo Dự Án
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project) => {
            const statusStyle = STATUS_STYLES[project.status] || STATUS_STYLES.DRAFT;
            
            return (
              <div key={project.id} className="group bg-white p-5 rounded-2xl shadow-sm hover:shadow-md border border-gray-100 transition-all flex flex-col gap-4">
                <div className="flex justify-between items-start">
                  <div className="flex gap-3.5 items-center">
                    <div className="w-11 h-11 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-100 text-gray-400 group-hover:bg-orange-500 group-hover:text-white group-hover:border-orange-100 transition-colors">
                      <Briefcase className="w-5 h-5 stroke-[2]" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-gray-400 block mb-1.5 tracking-wider uppercase">{project.code}</span>
                      <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wider border ${statusStyle.color}`}>
                        {statusStyle.label}
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={() => confirmDelete(project)}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div>
                  <Link href={`/dashboard/projects/${project.id}`} className="hover:text-orange-600 transition-colors">
                    <h3 className="text-base font-semibold text-gray-900 leading-snug mb-3 line-clamp-2">
                      {project.name}
                    </h3>
                  </Link>
                  <div className="space-y-2 mt-3">
                    <div className="flex items-center gap-2.5 text-sm text-gray-500 font-medium">
                      <User size={15} className="text-gray-400 shrink-0" />
                      <span className="truncate">{project.clientName || "Chưa có khách hàng"}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-sm text-gray-500 font-medium">
                      <MapPin size={15} className="text-gray-400 shrink-0" />
                      <span className="truncate">{project.address || "Chưa có địa chỉ"}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-sm text-gray-500 font-medium">
                      <Clock size={15} className="text-gray-400 shrink-0" />
                      <span>{new Date(project.createdAt?.toDate() || Date.now()).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {projects.length === 0 && (
            <div className="col-span-full h-48 flex flex-col items-center justify-center text-gray-400 bg-white rounded-2xl border border-gray-100 shadow-sm">
              <FolderOpen size={40} className="mb-3 text-gray-300" />
              <p className="font-medium text-sm text-gray-500">Chưa có dự án nào. Hãy tạo dự án đầu tiên!</p>
            </div>
          )}
        </div>
      </div>

      {isCreateOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-200" onClick={() => setIsCreateOpen(false)} />
          
          <div className="relative w-full max-w-[540px] bg-white shadow-xl rounded-2xl flex flex-col animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-hidden border border-gray-100">
            
            <div className="px-6 py-5 flex justify-between items-center shrink-0 border-b border-gray-100 bg-white">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500 tracking-wider uppercase mb-1">
                  <span className="text-orange-500 text-sm leading-none">&bull;</span> DỰ ÁN MỚI
                </div>
                <h2 className="text-xl font-bold text-gray-900 tracking-tight leading-none">
                  Khởi tạo hồ sơ
                </h2>
              </div>
              <button onClick={() => setIsCreateOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors">
                <X size={18} strokeWidth={2} />
              </button>
            </div>

            <form id="createProjectForm" onSubmit={handleCreateProject} className="flex-1 overflow-y-auto px-6 py-6 space-y-6 hide-scrollbar bg-gray-50/50">
              
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">Thông tin cơ bản</h3>
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  
                  <div className="flex items-center px-4 py-3.5 border-b border-gray-100 focus-within:bg-orange-50/30 transition-colors">
                    <label className="w-[110px] shrink-0 text-sm font-semibold text-gray-700">Mã dự án *</label>
                    <input required type="text" placeholder="VD: PRJ-001" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} className="flex-1 bg-transparent outline-none text-sm text-gray-900 font-bold uppercase placeholder:text-gray-400" />
                  </div>
                  
                  <div className="flex items-center px-4 py-3.5 border-b border-gray-100 focus-within:bg-orange-50/30 transition-colors">
                    <label className="w-[110px] shrink-0 text-sm font-semibold text-gray-700">Tên dự án *</label>
                    <input required type="text" placeholder="Biệt thự phố..." value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="flex-1 bg-transparent outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400" />
                  </div>
                  
                  <div className="flex items-center px-4 py-3.5 focus-within:bg-orange-50/30 transition-colors">
                    <label className="w-[110px] shrink-0 text-sm font-semibold text-gray-700">Địa chỉ</label>
                    <input type="text" placeholder="Nhập địa chỉ dự án..." value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="flex-1 bg-transparent outline-none text-sm text-gray-900 font-medium placeholder:text-gray-400" />
                  </div>

                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 ml-1">Khách hàng</h3>
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="flex items-center px-4 py-3.5 focus-within:bg-orange-50/30 transition-colors">
                    <label className="w-[110px] shrink-0 text-sm font-semibold text-gray-700">Khách hàng *</label>
                    <select required value={formData.clientId} onChange={handleCustomerChange} className={`flex-1 bg-transparent outline-none text-sm font-medium cursor-pointer ${!formData.clientId ? 'text-gray-400' : 'text-gray-900'}`}>
                      <option value="" disabled>-- Chọn từ danh bạ --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id} className="text-gray-900">{c.name} {c.phone ? `(${c.phone})` : ''}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

            </form>

            <div className="px-6 py-4 shrink-0 flex gap-3 bg-white border-t border-gray-100">
              <button type="button" onClick={() => setIsCreateOpen(false)} className="flex-1 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 py-2.5 rounded-lg font-medium text-sm transition-colors active:scale-95 shadow-sm">
                Hủy
              </button>
              <button type="submit" form="createProjectForm" disabled={isSubmitting} className="flex-[2] bg-orange-500 hover:bg-orange-600 disabled:opacity-70 text-white py-2.5 rounded-lg font-medium text-sm transition-colors active:scale-95 flex items-center justify-center shadow-sm shadow-orange-500/20">
                {isSubmitting ? "Đang lưu..." : "Xác nhận tạo Dự án"}
              </button>
            </div>
            
          </div>
        </div>
      )}

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity" onClick={() => !isDeleting && setIsDeleteModalOpen(false)}></div>
          <div className="relative bg-white p-6 rounded-2xl w-full max-w-[360px] shadow-xl animate-in zoom-in-95 duration-200 border border-gray-100">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle size={24} strokeWidth={2} />
              </div>
              <h2 className="text-lg font-bold text-gray-900 tracking-tight mb-2">Xóa dự án?</h2>
              <p className="text-gray-500 font-medium text-sm mb-6 leading-relaxed">
                Toàn bộ dữ liệu của <strong className="text-gray-900">"{projectToDelete?.name}"</strong> sẽ bị xóa vĩnh viễn.
              </p>
              <div className="flex flex-col gap-2 w-full">
                <button onClick={handleDelete} disabled={isDeleting} className="w-full bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-lg font-medium text-sm transition-all active:scale-95 shadow-sm">
                  {isDeleting ? "Đang xóa..." : "Xóa vĩnh viễn"}
                </button>
                <button onClick={() => setIsDeleteModalOpen(false)} disabled={isDeleting} className="w-full bg-gray-50 hover:bg-gray-100 text-gray-700 py-2.5 rounded-lg font-medium text-sm transition-all active:scale-95 border border-gray-200">
                  Hủy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}