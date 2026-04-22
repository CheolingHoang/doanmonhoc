"use client";

import { useState, useEffect } from "react";
import { 
  User, Shield, Save, Database, Cpu, Users, Plus, X, Lock, 
  Loader2, Settings, Box, Trash2, Search, KeySquare, Pencil, 
  ToggleRight, ToggleLeft, Receipt, Briefcase, FileText, Wrench, Bell, IdCard
} from "lucide-react";
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, query, where, getDocs, updateDoc } from "firebase/firestore";
import { getAuth, createUserWithEmailAndPassword, onAuthStateChanged } from "firebase/auth"; 
import { initializeApp, getApp } from "firebase/app"; 
import { db } from "@/lib/firebase/config";

// BẢN ĐỒ ICON ĐỂ RENDER ĐỘNG TỪ CHUỖI STRING
const ICON_MAP: Record<string, any> = { Box, FileText, Receipt, Bell, Database, Users, Shield, Briefcase };

// DANH SÁCH TÍNH NĂNG CHUẨN CỦA HỆ THỐNG CHEOLING
const DEFAULT_MODULES = [
  {
    id: "core_management", name: "Dự án & Tổng quan", icon: "Box",
    pages: [
      { id: "/dashboard", name: "Tổng quan (Dashboard)" },
      { id: "/dashboard/projects", name: "Quản lý Dự án" },
    ]
  },
  {
    id: "quote_system", name: "Hệ thống Báo giá", icon: "FileText",
    pages: [
      { id: "/dashboard/quotes", name: "Quản lý Báo giá" }
    ]
  },
  {
    id: "finance_system", name: "Tài chính & Kế toán", icon: "Receipt",
    pages: [
      { id: "/dashboard/accounting", name: "Ngân sách & Hóa đơn" }
    ]
  },
  {
    id: "approval_system", name: "Trung tâm Phê duyệt", icon: "Bell",
    pages: [
      { id: "/dashboard/notifications", name: "Xử lý Phê duyệt" }
    ]
  }
];

export default function SettingsPage() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState("accounts"); 
  const [isSaving, setIsSaving] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [permissionGroups, setPermissionGroups] = useState<any[]>([]);
  const [allPages, setAllPages] = useState<string[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [modalError, setModalError] = useState(""); 
  const [searchTerm, setSearchTerm] = useState("");
  
  const [formData, setFormData] = useState({
    id: "",
    authUid: "", 
    username: "", 
    fullName: "", 
    password: "", 
    role: "TECHNICAL", // Mặc định là Kỹ thuật viên
    allowedPages: ["/dashboard"] as string[]
  });

  const SECRET_SUFFIX = "@Cheoling2024";

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user?.email) {
        const q = query(collection(db, "users"), where("email", "==", user.email));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const u = snap.docs[0].data();
          setHasPermission(u.role === "ADMIN" || u.allowedPages?.includes("/dashboard/settings"));
        } else { setHasPermission(true); } 
      } else { setHasPermission(false); }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (hasPermission !== true) return;
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a:any) => a.role === 'ADMIN' ? -1 : 1));
    });
    const unsubModules = onSnapshot(doc(db, "system_configs", "permission_modules"), (d) => {
      const groups = d.exists() ? d.data().groups : DEFAULT_MODULES;
      setPermissionGroups(groups);
      setAllPages(groups.flatMap((g: any) => g.pages.map((p: any) => p.id)));
    });
    return () => { unsubUsers(); unsubModules(); };
  }, [hasPermission]);

  const handleTogglePage = (pageId: string) => {
    setFormData(prev => ({
      ...prev,
      allowedPages: prev.allowedPages.includes(pageId) 
        ? prev.allowedPages.filter(p => p !== pageId) 
        : [...prev.allowedPages, pageId]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    setIsSaving(true);
    
    try {
      if (modalMode === "add") {
        if (!formData.password) throw new Error("Vui lòng nhập mật khẩu!");
        const email = formData.username.trim().toLowerCase() + "@space.internal";
        const finalPassword = formData.password + SECRET_SUFFIX;
        
        const primaryApp = getApp();
        const secondaryApp = initializeApp(primaryApp.options, "Secondary");
        const secondaryAuth = getAuth(secondaryApp);
        
        const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, finalPassword);
        
        await addDoc(collection(db, "users"), {
          authUid: userCred.user.uid, 
          displayUsername: formData.username,
          fullName: formData.fullName,
          email, 
          role: formData.role,
          allowedPages: formData.role === "ADMIN" ? allPages : formData.allowedPages,
          createdAt: serverTimestamp()
        });
        
        await secondaryAuth.signOut();
      } else {
        if (formData.password.trim() !== "") {
          if (!formData.authUid) throw new Error("Dữ liệu cũ không có Auth UID. Không thể đổi mật khẩu.");
          const finalPassword = formData.password + SECRET_SUFFIX;
          const res = await fetch('/api/admin/users', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: formData.authUid, password: finalPassword })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Lỗi đổi mật khẩu Auth");
        }

        await updateDoc(doc(db, "users", formData.id), {
          fullName: formData.fullName,
          role: formData.role,
          allowedPages: formData.role === "ADMIN" ? allPages : formData.allowedPages
        });
      }
      setIsDrawerOpen(false);
    } catch (err: any) {
      setModalError(err.code === 'auth/email-already-in-use' ? "Tên đăng nhập này đã tồn tại!" : err.message);
    } finally { setIsSaving(false); }
  };

  const handleDeleteUser = async (u: any) => {
    if(!confirm(`Xác nhận xóa tài khoản: ${u.displayUsername}? Toàn bộ dữ liệu Auth sẽ bị xóa.`)) return;
    try {
      if (u.authUid) {
        const res = await fetch('/api/admin/users', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: u.authUid })
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Lỗi xóa Auth User");
        }
      }
      await deleteDoc(doc(db, "users", u.id));
      alert("Xóa tài khoản thành công!");
    } catch (error: any) {
      console.error(error);
      alert("Lỗi khi xóa: " + error.message);
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayUsername?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.fullName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (hasPermission === null) return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-50">
      <div className="bg-white px-8 py-6 rounded-2xl shadow-sm flex items-center gap-3 text-gray-900 font-bold border border-gray-100">
        <Loader2 className="w-6 h-6 animate-spin text-orange-500" /> Xác thực phân quyền...
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 selection:bg-orange-100 selection:text-orange-900 relative z-10 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Cài đặt Hệ thống</h1>
            <p className="text-gray-500 mt-1.5 font-medium text-sm">Quản lý định danh nhân sự, chức vụ và phân quyền truy cập.</p>
          </div>
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-[280px]">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4.5 h-4.5" />
              <input 
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Tìm nhân sự..." 
                className="w-full bg-white border border-gray-200 rounded-lg py-2.5 pl-11 pr-4 outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 text-sm text-gray-900 placeholder-gray-400 shadow-sm transition-all font-medium" 
              />
            </div>
            <button 
              onClick={() => { setModalMode("add"); setFormData({id:"", authUid:"", username:"", fullName:"", password:"", role:"TECHNICAL", allowedPages:[]}); setIsDrawerOpen(true); }}
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-lg font-medium transition-all shadow-sm shadow-orange-500/20 active:scale-95 text-sm"
            >
              <Plus size={18} strokeWidth={2.5} /> Cấp quyền mới
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-3 space-y-2">
            {[{ id: "accounts", label: "Quản lý Định danh", icon: Users }, { id: "api", label: "Cấu hình API", icon: Cpu }, { id: "security", label: "Lõi bảo mật", icon: Shield }].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between px-5 py-3.5 rounded-lg transition-all font-semibold text-sm ${activeTab === tab.id ? 'bg-white border border-gray-200 text-orange-600 shadow-sm' : 'bg-transparent text-gray-500 hover:bg-gray-200/50 hover:text-gray-900 border border-transparent'}`}>
                <div className="flex items-center gap-3"><tab.icon size={18} /> {tab.label}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-9">
            {activeTab === "accounts" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredUsers.map(u => (
                  <div key={u.id} className="group bg-white border border-gray-200 p-6 rounded-2xl hover:border-gray-300 transition-all shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg border ${u.role === 'ADMIN' || u.role === 'DIRECTOR' ? 'bg-gray-900 text-white border-gray-900' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                          {u.displayUsername?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-gray-900 tracking-tight">{u.fullName || u.displayUsername}</h3>
                          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] uppercase tracking-wider font-bold mt-1.5 border ${
                            u.role === 'ADMIN' ? 'bg-rose-50 text-rose-700 border-rose-200' : 
                            u.role === 'DIRECTOR' ? 'bg-purple-50 text-purple-700 border-purple-200' : 
                            u.role === 'ACCOUNTANT' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                            'bg-gray-100 text-gray-600 border-gray-200'
                          }`}>
                            {u.role === 'ADMIN' ? <Shield size={12} /> : 
                             u.role === 'DIRECTOR' ? <Briefcase size={12} /> : 
                             u.role === 'ACCOUNTANT' ? <Receipt size={12} /> : <Wrench size={12} />} 
                            {u.role}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setModalMode("edit"); setFormData({id:u.id, authUid:u.authUid, username:u.displayUsername, fullName:u.fullName, password:"", role:u.role, allowedPages:u.allowedPages||[]}); setIsDrawerOpen(true); }}
                          className="p-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-500 hover:text-gray-900 rounded-lg transition-colors active:scale-95"><Pencil size={16} /></button>
                        {u.role !== 'ADMIN' && (
                          <button onClick={() => handleDeleteUser(u)}
                            className="p-2.5 bg-white border border-gray-200 hover:bg-red-50 text-gray-500 hover:text-red-600 hover:border-red-200 rounded-lg transition-colors active:scale-95"><Trash2 size={16} /></button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[400px] border border-gray-200 bg-white rounded-2xl flex flex-col items-center justify-center text-gray-400 shadow-sm">
                <Settings size={40} className="mb-4 animate-spin-slow text-gray-300" />
                <p className="text-sm font-semibold">Chức năng đang được cập nhật...</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity" onClick={() => setIsDrawerOpen(false)} />
          <div className="relative w-full max-w-[450px] bg-white shadow-2xl h-full flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <h2 className="text-lg font-bold text-gray-900 tracking-tight">{modalMode === 'add' ? 'Cấp quyền mới' : 'Chỉnh sửa tài khoản'}</h2>
              <button onClick={() => setIsDrawerOpen(false)} className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 text-gray-500 active:scale-95 transition-colors"><X size={18} /></button>
            </div>

            <form id="identityForm" onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6 hide-scrollbar">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">Tên đăng nhập (Username) *</label>
                  <div className="relative">
                    <KeySquare className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input required type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} disabled={modalMode === 'edit'}
                      className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 font-semibold text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 transition-all" />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">Tên hiển thị *</label>
                  <div className="relative">
                    <IdCard className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} required
                      className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 font-semibold text-gray-900 transition-all" />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    {modalMode === 'add' ? 'Mật khẩu truy cập *' : 'Mật khẩu mới (Để trống nếu không đổi)'}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                      required={modalMode === 'add'} 
                      type="text" 
                      value={formData.password} 
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      placeholder={modalMode === 'edit' ? "••••••••" : ""}
                      className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 font-semibold text-gray-900 transition-all" 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-semibold text-gray-700 block mb-2">Chức vụ & Vai trò</label>
                <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "ADMIN", label: "Admin", icon: Shield }, 
                  { id: "DIRECTOR", label: "Giám đốc", icon: Briefcase },
                  { id: "ACCOUNTANT", label: "Kế toán", icon: Receipt },
                  { id: "TECHNICAL", label: "Kỹ thuật", icon: Wrench }
                ].map(role => (                   
                  <button key={role.id} type="button" onClick={() => setFormData({...formData, role: role.id})}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${formData.role === role.id ? 'bg-orange-50 border-orange-500 text-orange-600 shadow-sm' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'}`}>
                      <role.icon size={22} strokeWidth={2.5} />
                      <p className="text-xs font-bold tracking-wide">{role.label}</p>
                    </button>
                  ))}
                </div>
              </div>

             {formData.role !== "ADMIN" && formData.role !== "DIRECTOR" && (
                <div className="space-y-4 pt-6 border-t border-gray-100">
                  <label className="text-sm font-semibold text-gray-700 block mb-2">Phân vùng cho phép truy cập</label>
                  {permissionGroups.map((group, idx) => {
                    const GIcon = ICON_MAP[group.icon] || Box;
                    return (
                      <div key={idx} className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                        <div className="flex items-center gap-2 text-gray-900 font-bold text-sm mb-3">
                          <GIcon size={16} className="text-orange-500" /> {group.name}
                        </div>
                        <div className="space-y-2">
                          {group.pages.map((page: any) => {
                            const active = formData.allowedPages.includes(page.id);
                            return (
                              <button key={page.id} type="button" onClick={() => handleTogglePage(page.id)}
                                className={`w-full flex items-center justify-between p-3 rounded-lg transition-all border ${active ? 'bg-white border-orange-200 shadow-sm text-orange-600' : 'bg-transparent border-transparent text-gray-500 hover:bg-gray-200/50'}`}>
                                <span className="text-sm font-semibold">{page.name}</span>
                                {active ? <ToggleRight size={22} className="text-orange-500" /> : <ToggleLeft size={22} className="text-gray-400" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </form>

            <div className="p-6 border-t border-gray-100 bg-gray-50">
              {modalError && <p className="text-xs text-red-600 font-bold mb-3">⚠️ {modalError}</p>}
              <div className="flex gap-3">
                <button type="button" onClick={() => setIsDrawerOpen(false)} className="flex-1 bg-white border border-gray-200 text-gray-700 py-3 rounded-lg font-semibold text-sm active:scale-95 shadow-sm hover:bg-gray-50 transition-colors">Hủy</button>
                <button type="submit" form="identityForm" disabled={isSaving} className="flex-1 bg-gray-900 hover:bg-gray-800 text-white py-3 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 shadow-sm transition-colors disabled:opacity-70">
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Lưu thiết lập
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style dangerouslySetInnerHTML={{ __html: `
        .animate-spin-slow { animation: spin 4s linear infinite; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      ` }} />
    </div>
  );
}