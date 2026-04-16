"use client";

import { useState, useEffect } from "react";
import { 
  User, Shield, Save, Database, Cpu, Users, Plus, X, Lock, 
  Loader2, Settings, Box, Camera, CheckCircle2, AlertTriangle, UserPlus, 
  KeySquare, Check, Pencil, Bot, Zap, LayoutDashboard, IdCard, AlertOctagon, Trash2, Search
} from "lucide-react";
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, query, where, getDocs, updateDoc, setDoc } from "firebase/firestore";
import { getAuth, createUserWithEmailAndPassword, onAuthStateChanged } from "firebase/auth"; 
import { initializeApp, getApp } from "firebase/app"; 
import { db } from "@/lib/firebase/config"; // Đảm bảo đường dẫn này đúng với project của bạn

const ICON_MAP: Record<string, any> = {
  Box, Camera, Bot, Settings, Users, Database, Shield, Zap, LayoutDashboard
};

const DEFAULT_MODULES = [
  {
    id: "rental_workspace",
    name: "Rental Workspace",
    icon: "Box",
    pages: [
      { id: "/dashboard/overview", name: "Tổng quan Rental" },
      { id: "/dashboard/rentals", name: "Quản lý Lệnh thuê" },
      { id: "/dashboard/equipment", name: "Kho thiết bị" },
      { id: "/dashboard/customers", name: "Dữ liệu Khách hàng" },
      { id: "/dashboard/ai-settings", name: "Cấu hình AI Core" },
    ]
  },
  {
    id: "client_proofing",
    name: "Client Proofing",
    icon: "Camera",
    pages: [
      { id: "/dashboard/customers", name: "Dữ liệu Khách hàng" },
      { id: "/dashboard/project", name: "Dự án Duyệt ảnh" },
    ]
  },
  {
    id: "automation_bot",
    name: "Automation Core",
    icon: "Bot",
    pages: [
      { id: "/dashboard/cfs-bot", name: "Bot Duyệt CFS" },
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [modalError, setModalError] = useState(""); 
  const [searchTerm, setSearchTerm] = useState("");
  
  const [formData, setFormData] = useState({
    id: "",
    username: "", 
    fullName: "", 
    password: "", 
    role: "Nhân viên",
    allowedPages: ["/dashboard/overview"] as string[]
  });

  // 1. Xác thực quyền Admin
  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user?.email) {
        const q = query(collection(db, "app_users"), where("email", "==", user.email));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const u = snap.docs[0].data();
          setHasPermission(u.role === "Admin" || u.allowedPages?.includes("/dashboard/settings"));
        } else { setHasPermission(true); } // Fallback cho tài khoản đầu tiên
      } else { setHasPermission(false); }
    });
    return () => unsub();
  }, []);

  // 2. Lấy data realtime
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
        let email = formData.username.trim().toLowerCase() + (formData.username.includes('@') ? '' : '@space.internal');
        const pass = formData.password + "SpaceVN@2026";
        const primaryApp = getApp();
        const secondaryApp = initializeApp(primaryApp.options, "Secondary");
        const secondaryAuth = getAuth(secondaryApp);
        await createUserWithEmailAndPassword(secondaryAuth, email, pass);
        await addDoc(collection(db, "app_users"), {
          displayUsername: formData.username,
          fullName: formData.fullName,
          email, role: formData.role,
          allowedPages: formData.role === "Admin" ? allPages : formData.allowedPages,
          createdAt: serverTimestamp()
        });
        await secondaryAuth.signOut();
      } else {
        await updateDoc(doc(db, "app_users", formData.id), {
          displayUsername: formData.username,
          fullName: formData.fullName,
          role: formData.role,
          allowedPages: formData.role === "Admin" ? allPages : formData.allowedPages
        });
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setModalError(err.code === 'auth/email-already-in-use' ? "Username này đã tồn tại!" : err.message);
    } finally { setIsSaving(false); }
  };

  const filteredUsers = users.filter(u => 
    u.displayUsername?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.fullName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (hasPermission === null) return <div className="h-screen flex items-center justify-center bg-black"><Loader2 className="animate-spin text-indigo-500" /></div>;
  if (hasPermission === false) return <div className="h-screen flex flex-col items-center justify-center bg-black text-white p-6 text-center"><Lock size={48} className="text-red-500 mb-4" /><h1 className="text-2xl font-black italic uppercase">Truy cập bị chặn</h1><p className="text-zinc-500">Bạn không có quyền quản trị hệ thống.</p></div>;

  return (
    <div className="p-4 md:p-8 bg-[#050505] min-h-screen text-white selection:bg-indigo-500/30">
      <div className="max-w-7xl mx-auto">
        
        {/* HEADER AREA */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 bg-white/[0.02] border border-white/5 p-8 rounded-[32px] backdrop-blur-md">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-indigo-400">
              <Zap size={14} className="fill-current animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-[0.4em]">Cheoling Command Hub</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic leading-none">Cài đặt <span className="text-indigo-500">Hệ thống</span></h1>
            <p className="text-zinc-500 text-sm font-medium">Quản lý định danh nhân sự và phân vùng bảo mật tầng cao.</p>
          </div>
          <div className="flex gap-4 w-full md:w-auto">
             <div className="relative flex-1 md:w-64">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
                <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Tìm nhân sự..." className="w-full bg-black/40 border border-white/10 rounded-2xl py-3 pl-12 pr-4 outline-none focus:border-indigo-500 transition-all text-sm font-bold" />
             </div>
             <button onClick={() => { setModalMode("add"); setFormData({id:"", username:"", fullName:"", password:"", role:"Nhân viên", allowedPages:[]}); setIsModalOpen(true); }}
               className="bg-white text-black px-6 py-3 rounded-2xl font-black text-xs uppercase italic tracking-tighter hover:bg-indigo-400 transition-all shadow-lg shadow-white/5 flex items-center gap-2">
               <UserPlus size={16} /> Cấp Identity mới
             </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* TAB NAVIGATION */}
          <div className="lg:col-span-3 space-y-2">
            {[
              { id: "accounts", label: "Identity Manager", icon: Users },
              { id: "api", label: "Bridge Tích hợp", icon: Cpu },
              { id: "security", label: "Lõi bảo mật", icon: Shield },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center justify-between px-6 py-4 rounded-2xl transition-all border font-black text-[11px] uppercase tracking-widest italic ${activeTab === tab.id ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400 shadow-[inset_0_0_20px_rgba(99,102,241,0.05)]' : 'bg-transparent border-white/5 text-zinc-600 hover:border-white/10 hover:text-zinc-300'}`}>
                <div className="flex items-center gap-3"><tab.icon size={16} /> {tab.label}</div>
                {activeTab === tab.id && <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full shadow-[0_0_8px_#6366f1]" />}
              </button>
            ))}
          </div>

          {/* LIST AREA */}
          <div className="lg:col-span-9">
            {activeTab === "accounts" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {filteredUsers.map(u => (
                  <div key={u.id} className="group bg-zinc-900/20 border border-white/5 p-6 rounded-[28px] hover:bg-zinc-900/40 hover:border-indigo-500/30 transition-all backdrop-blur-sm relative overflow-hidden">
                    <div className="flex justify-between items-start relative z-10">
                      <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shadow-2xl transition-transform group-hover:scale-110 ${u.role === 'Admin' ? 'bg-gradient-to-br from-indigo-600 to-purple-800 text-white shadow-indigo-500/20' : 'bg-zinc-800 text-zinc-500'}`}>
                          {u.displayUsername?.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-lg font-black tracking-tight uppercase italic group-hover:text-indigo-400 transition-colors">{u.fullName || u.displayUsername}</h3>
                          <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-[0.2em] mt-1 ${u.role === 'Admin' ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/20' : 'bg-white/5 text-zinc-500 border border-white/5'}`}>
                            {u.role === 'Admin' ? <Shield size={10} /> : <User size={10} />} {u.role}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => { setModalMode("edit"); setFormData({id:u.id, username:u.displayUsername, fullName:u.fullName, password:"••••••••", role:u.role, allowedPages:u.allowedPages||[]}); setIsModalOpen(true); }}
                          className="p-2.5 bg-white/5 hover:bg-indigo-500/20 hover:text-indigo-400 rounded-xl transition-all border border-transparent hover:border-indigo-500/30"><Pencil size={14} /></button>
                        {u.role !== 'Admin' && (
                          <button onClick={async () => { if(confirm("Xác nhận xóa định danh?")) await deleteDoc(doc(db,"app_users", u.id)); }}
                            className="p-2.5 bg-white/5 hover:bg-red-500/20 hover:text-red-400 rounded-xl transition-all border border-transparent hover:border-red-500/30"><Trash2 size={14} /></button>
                        )}
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-white/5 relative z-10">
                      <p className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-600 mb-3 flex items-center gap-2"><Database size={10} /> Phân vùng workspace</p>
                      <div className="flex flex-wrap gap-1.5 italic">
                        {u.role === 'Admin' ? (
                          <span className="text-[10px] font-black text-indigo-500/80 tracking-tighter underline decoration-indigo-500/30 underline-offset-4 uppercase">Root_System_Access (Bảo mật tuyệt đối)</span>
                        ) : (
                          u.allowedPages?.map((p: string, i: number) => (
                            <span key={i} className="px-3 py-1 bg-white/5 border border-white/5 rounded-lg text-[10px] text-zinc-400 group-hover:text-zinc-200 transition-colors uppercase font-bold tracking-tighter">
                              {p.split('/').pop()?.replace('-', ' ')}
                            </span>
                          )) || <span className="text-[10px] text-zinc-700 italic">No access</span>
                        )}
                      </div>
                    </div>
                    {/* Background Glow Effect */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 blur-[40px] rounded-full -z-0" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-96 border border-white/5 rounded-[40px] flex flex-col items-center justify-center text-zinc-800 bg-white/[0.01]">
                <Settings size={40} className="mb-4 animate-spin-slow" />
                <p className="text-xs font-black uppercase tracking-[0.5em] italic">Dữ liệu đang được đồng bộ...</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL IDENTITY (CHEOLING DESIGN) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-2xl bg-[#080808] border border-white/10 rounded-[40px] overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)] animate-in zoom-in-95 duration-200">
            <div className="p-10 border-b border-white/5 flex justify-between items-center bg-gradient-to-br from-white/[0.03] to-transparent">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-600/30 transform -rotate-6">
                  {modalMode === 'add' ? <UserPlus className="text-white" size={24} /> : <Pencil className="text-white" size={24} />}
                </div>
                <div>
                  <h2 className="text-2xl font-black tracking-tighter uppercase italic">{modalMode === 'add' ? 'Cấp Identity' : 'Sửa Identity'}</h2>
                  <p className="text-zinc-500 text-[9px] font-black uppercase tracking-[0.4em] mt-1 italic">Security Layer 02 Authentication</p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-zinc-500 transition-all"><X size={20}/></button>
            </div>

            <form onSubmit={handleSubmit} className="p-10 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 ml-1 italic">Username ID</label>
                  <div className="relative">
                    <KeySquare className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={16} />
                    <input required type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})}
                      placeholder="VD: nv_sale01" className="w-full bg-white/5 border border-white/5 rounded-2xl pl-12 pr-6 py-4 outline-none focus:border-indigo-500 transition-all font-black tracking-tighter" />
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 ml-1 italic">Passcode</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={16} />
                    <input required type="text" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})}
                      className="w-full bg-white/5 border border-white/5 rounded-2xl pl-12 pr-6 py-4 outline-none focus:border-indigo-500 transition-all font-black tracking-tighter" />
                  </div>
                </div>
                <div className="md:col-span-2 space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 ml-1 italic">Tên hiển thị nội bộ</label>
                  <div className="relative">
                    <IdCard className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={16} />
                    <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})}
                      placeholder="VD: NGUYỄN VĂN A" className="w-full bg-white/5 border border-white/5 rounded-2xl pl-12 pr-6 py-4 outline-none focus:border-indigo-500 transition-all font-black tracking-tighter" />
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 ml-1 italic">Xác nhận phân vùng (Identity Level)</label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: "Admin", label: "System Administrator", icon: Shield, desc: "Toàn quyền điều khiển lõi." },
                    { id: "Nhân viên", label: "Standard Identity", icon: User, desc: "Phân quyền theo workspace." }
                  ].map(role => (
                    <button key={role.id} type="button" onClick={() => setFormData({...formData, role: role.id})}
                      className={`flex flex-col items-center text-center gap-4 p-8 rounded-[32px] border transition-all ${formData.role === role.id ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400' : 'bg-transparent border-white/5 text-zinc-600 hover:border-white/10'}`}>
                      <role.icon size={28} />
                      <div>
                         <p className="text-[11px] font-black uppercase tracking-tighter italic">{role.label}</p>
                         <p className="text-[9px] font-medium opacity-50 mt-1">{role.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {formData.role === "Nhân viên" && (
                <div className="space-y-8 animate-in slide-in-from-top-4">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 ml-1 italic">Cấp phép Workspace Segment</label>
                  {permissionGroups.map((group, idx) => {
                    const GIcon = ICON_MAP[group.icon] || Box;
                    return (
                      <div key={idx} className="bg-white/[0.02] border border-white/5 rounded-[32px] p-8">
                        <div className="flex items-center gap-3 text-indigo-400 font-black text-[10px] uppercase tracking-[0.3em] mb-6 italic">
                          <GIcon size={14} className="fill-current" /> {group.name}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {group.pages.map((page: any) => {
                            const active = formData.allowedPages.includes(page.id);
                            return (
                              <button key={page.id} type="button" onClick={() => handleTogglePage(page.id)}
                                className={`flex items-center justify-between p-4 px-5 rounded-2xl border transition-all ${active ? 'bg-indigo-600/10 border-indigo-500/40 text-white' : 'bg-black/50 border-white/5 text-zinc-600 hover:border-white/10'}`}>
                                <span className="text-xs font-black tracking-tight uppercase italic">{page.name}</span>
                                <div className={`w-8 h-4 rounded-full relative transition-colors ${active ? 'bg-indigo-500' : 'bg-zinc-800 border border-white/5'}`}>
                                  <div className={`absolute top-1 w-2 h-2 rounded-full bg-white transition-all ${active ? 'left-5' : 'left-1'}`} />
                                </div>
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

            <div className="p-10 border-t border-white/5 bg-zinc-900/40 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex-1">
                {modalError && <p className="text-[9px] text-red-500 font-black uppercase italic animate-pulse flex items-center gap-2"><AlertTriangle size={12}/> {modalError}</p>}
              </div>
              <div className="flex items-center gap-6 w-full sm:w-auto">
                <button type="button" onClick={() => setIsModalOpen(false)} className="text-zinc-600 text-xs font-black uppercase italic tracking-widest hover:text-white transition-colors">Hủy bỏ</button>
                <button type="submit" disabled={isSaving} className="flex-1 sm:flex-none bg-white text-black px-12 py-4 rounded-2xl font-black text-xs uppercase italic tracking-tighter hover:bg-indigo-400 transition-all flex items-center justify-center gap-3 shadow-xl shadow-white/5">
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} 
                  Xác nhận lưu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 3px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
        .animate-spin-slow { animation: spin 8s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}