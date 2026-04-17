"use client";

import { useState, useEffect } from "react";
import { 
  User, Shield, Save, Database, Cpu, Users, Plus, X, Lock, 
  Loader2, Settings, Box, Camera, Bot, Zap, IdCard, Trash2, Search, KeySquare, Pencil, ToggleRight, ToggleLeft
} from "lucide-react";
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, query, where, getDocs, updateDoc } from "firebase/firestore";
import { getAuth, createUserWithEmailAndPassword, onAuthStateChanged } from "firebase/auth"; 
import { initializeApp, getApp } from "firebase/app"; 
import { db } from "@/lib/firebase/config";

const ICON_MAP: Record<string, any> = { Box, Camera, Bot, Settings, Users, Database, Shield, Zap };

const DEFAULT_MODULES = [
  {
    id: "rental_workspace", name: "Rental Workspace", icon: "Box",
    pages: [
      { id: "/dashboard/overview", name: "Tổng quan Rental" },
      { id: "/dashboard/rentals", name: "Quản lý Lệnh thuê" },
      { id: "/dashboard/equipment", name: "Kho thiết bị" },
      { id: "/dashboard/customers", name: "Dữ liệu Khách hàng" },
      { id: "/dashboard/ai-settings", name: "Cấu hình AI Core" },
    ]
  },
  {
    id: "client_proofing", name: "Client Proofing", icon: "Camera",
    pages: [
      { id: "/dashboard/customers", name: "Dữ liệu Khách hàng" },
      { id: "/dashboard/project", name: "Dự án Duyệt ảnh" },
    ]
  },
  {
    id: "automation_bot", name: "Automation Core", icon: "Bot",
    pages: [{ id: "/dashboard/cfs-bot", name: "Bot Duyệt CFS" }]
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
    authUid: "", // QUAN TRỌNG: Lưu UID của Firebase Auth
    username: "", 
    fullName: "", 
    password: "", 
    role: "Nhân viên",
    allowedPages: ["/dashboard/overview"] as string[]
  });

  const SECRET_SUFFIX = "@Cheoling2024";

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user?.email) {
        const q = query(collection(db, "app_users"), where("email", "==", user.email));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const u = snap.docs[0].data();
          setHasPermission(u.role === "Admin" || u.allowedPages?.includes("/dashboard/settings"));
        } else { setHasPermission(true); } 
      } else { setHasPermission(false); }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (hasPermission !== true) return;
    const unsubUsers = onSnapshot(collection(db, "app_users"), (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a:any) => a.role === 'Admin' ? -1 : 1));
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
        
        // ĐỘN MẬT KHẨU LÚC TẠO MỚI
        const finalPassword = formData.password + SECRET_SUFFIX;
        
        // 1. Tạo Auth User bằng Secondary App
        const primaryApp = getApp();
        const secondaryApp = initializeApp(primaryApp.options, "Secondary");
        const secondaryAuth = getAuth(secondaryApp);
        
        const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, finalPassword);
        
        // 2. Lưu vào Firestore kèm authUid
        await addDoc(collection(db, "app_users"), {
          authUid: userCred.user.uid, // BẮT BUỘC CÓ DÒNG NÀY ĐỂ SAU NÀY QUẢN LÝ
          displayUsername: formData.username,
          fullName: formData.fullName,
          email, 
          role: formData.role,
          allowedPages: formData.role === "Admin" ? allPages : formData.allowedPages,
          createdAt: serverTimestamp()
        });
        
        await secondaryAuth.signOut();
      } else {
        // CẬP NHẬT TÀI KHOẢN
        // Nếu có nhập mật khẩu mới, gọi API để cập nhật Auth
        if (formData.password.trim() !== "") {
          if (!formData.authUid) throw new Error("Dữ liệu cũ không có Auth UID. Không thể đổi mật khẩu.");
          
          // ĐỘN MẬT KHẨU LÚC ĐỔI PASS MỚI
          const finalPassword = formData.password + SECRET_SUFFIX;

          const res = await fetch('/api/admin/users', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: formData.authUid, password: finalPassword })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Lỗi đổi mật khẩu Auth");
        }

        // Cập nhật thông tin trên Firestore
        await updateDoc(doc(db, "app_users", formData.id), {
          fullName: formData.fullName,
          role: formData.role,
          allowedPages: formData.role === "Admin" ? allPages : formData.allowedPages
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
      // 1. Xóa trong Firebase Auth thông qua API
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
      
      // 2. Xóa document trong Firestore
      await deleteDoc(doc(db, "app_users", u.id));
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
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="bg-white/60 backdrop-blur-xl px-8 py-6 rounded-3xl shadow-xl flex items-center gap-3 text-slate-800 font-bold border border-white/60">
        <Loader2 className="w-6 h-6 animate-spin text-teal-600" /> Xác thực phân quyền...
      </div>
    </div>
  );

  return (
    <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto space-y-6 md:space-y-8 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Cài đặt Hệ thống</h1>
          <p className="text-slate-600 mt-1 font-medium">Quản lý định danh nhân sự sạch (Username & Password).</p>
        </div>
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Tìm nhân sự..." 
              className="w-full bg-white/50 backdrop-blur-md border border-white/70 rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:bg-white/80 focus:border-teal-500 text-slate-900 placeholder-slate-400 shadow-sm font-medium" 
            />
          </div>
          <button 
            onClick={() => { setModalMode("add"); setFormData({id:"", authUid:"", username:"", fullName:"", password:"", role:"Nhân viên", allowedPages:[]}); setIsDrawerOpen(true); }}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-2xl font-bold transition-all shadow-xl active:scale-95 whitespace-nowrap"
          >
            <Plus size={18} className="stroke-[2.5]" /> Cấp quyền mới
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-3 space-y-2">
          {[{ id: "accounts", label: "Quản lý Định danh", icon: Users }, { id: "api", label: "Cấu hình API", icon: Cpu }, { id: "security", label: "Lõi bảo mật", icon: Shield }].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl transition-all font-bold ${activeTab === tab.id ? 'bg-white/80 border border-white text-teal-700 shadow-md' : 'bg-white/30 text-slate-600 hover:bg-white/50'}`}>
              <div className="flex items-center gap-3"><tab.icon size={18} /> {tab.label}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-9">
          {activeTab === "accounts" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredUsers.map(u => (
                <div key={u.id} className="group bg-white/60 backdrop-blur-xl border border-white/90 p-6 rounded-[2rem] hover:bg-white/80 transition-all shadow-sm">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl ${u.role === 'Admin' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
                        {u.displayUsername?.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 tracking-tight">{u.fullName || u.displayUsername}</h3>
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold mt-1.5 border ${u.role === 'Admin' ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {u.role === 'Admin' ? <Shield size={12} /> : <User size={12} />} {u.role}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => { setModalMode("edit"); setFormData({id:u.id, authUid:u.authUid, username:u.displayUsername, fullName:u.fullName, password:"", role:u.role, allowedPages:u.allowedPages||[]}); setIsDrawerOpen(true); }}
                        className="p-2.5 bg-white border border-slate-200 hover:bg-teal-50 hover:text-teal-700 rounded-xl transition-all active:scale-95"><Pencil size={16} /></button>
                      {u.role !== 'Admin' && (
                        <button onClick={() => handleDeleteUser(u)}
                          className="p-2.5 bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 rounded-xl transition-all active:scale-95"><Trash2 size={16} /></button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-[400px] border border-white/60 bg-white/40 backdrop-blur-md rounded-[2rem] flex flex-col items-center justify-center text-slate-500">
              <Settings size={40} className="mb-4 animate-spin-slow text-teal-600/50" />
              <p className="text-sm font-bold">Chức năng đang được cập nhật...</p>
            </div>
          )}
        </div>
      </div>

      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm" onClick={() => setIsDrawerOpen(false)} />
          <div className="relative w-full max-w-[450px] bg-white/90 backdrop-blur-2xl shadow-xl h-full flex flex-col animate-in slide-in-from-right border-l border-white/50">
            <div className="p-6 border-b border-slate-200/60 flex justify-between items-center bg-white/50">
              <h2 className="text-xl font-bold text-slate-900">{modalMode === 'add' ? 'Cấp quyền mới' : 'Chỉnh sửa'}</h2>
              <button onClick={() => setIsDrawerOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 active:scale-95"><X size={18} /></button>
            </div>

            <form id="identityForm" onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 ml-1">Tên đăng nhập (Username)</label>
                  <div className="relative">
                    <KeySquare className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input required type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} disabled={modalMode === 'edit'}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 py-3 outline-none focus:bg-white focus:border-teal-500 font-bold text-slate-900 disabled:opacity-60" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 ml-1">Tên hiển thị</label>
                  <div className="relative">
                    <IdCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 py-3 outline-none focus:bg-white focus:border-teal-500 font-bold text-slate-900" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 ml-1">
                    {modalMode === 'add' ? 'Mật khẩu (Passcode)' : 'Mật khẩu mới (Để trống nếu không đổi)'}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      required={modalMode === 'add'} 
                      type="text" 
                      value={formData.password} 
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      placeholder={modalMode === 'edit' ? "••••••••" : ""}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 py-3 outline-none focus:bg-white focus:border-teal-500 font-bold text-slate-900" 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 ml-1">Cấp độ truy cập</label>
                <div className="grid grid-cols-2 gap-3">
                  {[{ id: "Admin", label: "Quản trị viên", icon: Shield }, { id: "Nhân viên", label: "Nhân viên", icon: User }].map(role => (
                    <button key={role.id} type="button" onClick={() => setFormData({...formData, role: role.id})}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${formData.role === role.id ? 'bg-teal-50 border-teal-500 text-teal-700 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                      <role.icon size={24} />
                      <p className="text-sm font-bold">{role.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              {formData.role === "Nhân viên" && (
                <div className="space-y-4 pt-4 border-t border-slate-200/60">
                  <label className="text-xs font-bold text-slate-700 ml-1">Chọn phân vùng</label>
                  {permissionGroups.map((group, idx) => {
                    const GIcon = ICON_MAP[group.icon] || Box;
                    return (
                      <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                        <div className="flex items-center gap-2 text-slate-800 font-bold text-sm mb-3">
                          <GIcon size={16} className="text-teal-600" /> {group.name}
                        </div>
                        <div className="space-y-2">
                          {group.pages.map((page: any) => {
                            const active = formData.allowedPages.includes(page.id);
                            return (
                              <button key={page.id} type="button" onClick={() => handleTogglePage(page.id)}
                                className={`w-full flex items-center justify-between p-3 rounded-xl transition-all border ${active ? 'bg-white border-teal-200 shadow-sm text-teal-700' : 'bg-transparent border-transparent text-slate-600'}`}>
                                <span className="text-sm font-bold">{page.name}</span>
                                {active ? <ToggleRight size={24} className="text-teal-600" /> : <ToggleLeft size={24} className="text-slate-400" />}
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

            <div className="p-6 border-t border-slate-200/60 bg-slate-50/80">
              {modalError && <p className="text-xs text-rose-600 font-bold mb-3">⚠️ {modalError}</p>}
              <div className="flex gap-3">
                <button type="button" onClick={() => setIsDrawerOpen(false)} className="flex-1 bg-white border border-slate-300 text-slate-700 py-3.5 rounded-xl font-bold active:scale-95 shadow-sm">Hủy</button>
                <button type="submit" form="identityForm" disabled={isSaving} className="flex-1 bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 active:scale-95 shadow-lg">
                  {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} Lưu thiết lập
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style dangerouslySetInnerHTML={{ __html: `
        .animate-spin-slow { animation: spin 8s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      ` }} />
    </div>
  );
}