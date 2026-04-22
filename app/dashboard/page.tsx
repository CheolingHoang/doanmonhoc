"use client";

import { useState, useEffect } from "react";
import { 
  TrendingUp, Clock, CheckCircle2, AlertCircle,
  FolderOpen, Search, ChevronRight, Loader2, ArrowRight
} from "lucide-react";
import Link from "next/link";
import { collection, onSnapshot, query, where, getDocs } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { db } from "@/lib/firebase/config";

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'DRAFT': return 'Bản nháp';
    case 'QUOTING': return 'Đang báo giá';
    case 'PENDING_APPROVAL': return 'Chờ duyệt';
    case 'IN_PROGRESS': return 'Đang thi công';
    case 'COMPLETED': return 'Đã nghiệm thu';
    case 'CANCELLED': return 'Đã hủy';
    default: return status || 'Bản nháp';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'DRAFT': return 'bg-gray-100 text-gray-600 border-gray-200';
    case 'QUOTING': return 'bg-orange-50 text-orange-600 border-orange-100';
    case 'PENDING_APPROVAL': return 'bg-yellow-50 text-yellow-600 border-yellow-100';
    case 'IN_PROGRESS': return 'bg-blue-50 text-blue-600 border-blue-100';
    case 'COMPLETED': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    case 'CANCELLED': return 'bg-red-50 text-red-600 border-red-100';
    default: return 'bg-gray-100 text-gray-600 border-gray-200';
  }
};

export default function DashboardPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const auth = getAuth();
    
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      try {
        if (user?.email) {
          const q = query(collection(db, "users"), where("email", "==", user.email));
          const snap = await getDocs(q);
          if (!snap.empty) {
            const userData = snap.docs[0].data();
            setUserName(userData.fullName || userData.displayUsername || "Bạn");
          }
        }
      } catch (err: any) {
        console.error("Lỗi lấy thông tin User:", err);
        setErrorMessage("Không thể xác thực quyền truy cập Firestore.");
      }
    });

    const unsubProjects = onSnapshot(collection(db, "projects"), 
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        data.sort((a: any, b: any) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
        setProjects(data);
        setLoading(false);
      },
      (err) => {
        console.error("Lỗi lấy danh sách dự án:", err);
        setErrorMessage("Lỗi đồng bộ dữ liệu: " + err.message);
        setLoading(false);
      }
    );

    return () => {
      unsubAuth();
      unsubProjects();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="bg-white px-6 py-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3 text-gray-600 font-medium text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" /> Đang đồng bộ dữ liệu...
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 bg-gray-50">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-red-100 text-center max-w-md">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Hệ thống gặp sự cố</h2>
          <p className="text-gray-500 text-sm mb-6">{errorMessage}</p>
          <button onClick={() => window.location.reload()} className="bg-gray-900 text-white px-5 py-2.5 rounded-lg font-medium shadow-sm hover:bg-gray-800 transition-colors">
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const inProgressCount = projects.filter(p => p.status === 'IN_PROGRESS').length;
  const pendingCount = projects.filter(p => !p.status || ['DRAFT', 'QUOTING', 'PENDING_APPROVAL'].includes(p.status)).length;
  const completedCount = projects.filter(p => p.status === 'COMPLETED').length;
  const cancelledCount = projects.filter(p => p.status === 'CANCELLED').length;

  const stats = [
    { label: "Đang thi công", value: inProgressCount.toString().padStart(2, '0'), icon: TrendingUp, color: "text-blue-600 bg-blue-50" },
    { label: "Đang & Chờ báo giá", value: pendingCount.toString().padStart(2, '0'), icon: Clock, color: "text-orange-500 bg-orange-50" },
    { label: "Đã nghiệm thu", value: completedCount.toString().padStart(2, '0'), icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
    { label: "Đã hủy/Từ chối", value: cancelledCount.toString().padStart(2, '0'), icon: AlertCircle, color: "text-red-600 bg-red-50" },
  ];

  const recentProjects = projects.slice(0, 4);
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="min-h-screen pb-28 md:pb-12">
      
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-200 px-6 py-5 flex items-center justify-between">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            Xin chào, {userName}!
          </h1>
          <p className="text-gray-500 text-sm font-medium mt-1 capitalize">{today}</p>
        </div>
        <div className="flex items-center gap-4">
          <button className="w-10 h-10 rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-600 transition-colors">
            <Search className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 pt-8 space-y-8">
        
        <section>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {stats.map((stat, i) => (
              <div key={i} className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-[140px] hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color}`}>
                    <stat.icon className="w-5 h-5 stroke-[2]" />
                  </div>
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-gray-900 tracking-tight mb-1">{stat.value}</h3>
                  <p className="text-gray-500 font-medium text-sm">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 uppercase tracking-wide">
              <span className="text-orange-500 text-lg leading-none">&bull;</span> Dự án gần đây
            </div>
            <Link href="/dashboard/projects" className="text-orange-600 font-medium text-sm flex items-center gap-1 hover:text-orange-700 transition-colors">
              Xem tất cả <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-2">
            {recentProjects.length > 0 ? (
              <div className="flex flex-col gap-1">
                {recentProjects.map((project) => (
                  <Link href={`/dashboard/projects/${project.id}`} key={project.id} className="p-3 sm:p-4 flex items-center justify-between hover:bg-gray-50 transition-colors rounded-xl group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-50 border border-gray-100 rounded-xl flex items-center justify-center text-gray-400 group-hover:bg-white group-hover:text-orange-500 group-hover:border-orange-100 group-hover:shadow-sm transition-all shrink-0 relative">
                        <FolderOpen className="w-5 h-5 stroke-[2]" />
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100 text-gray-400 group-hover:text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          <ArrowRight size={12} strokeWidth={2.5} />
                        </div>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <h3 className="text-gray-900 font-semibold text-sm sm:text-base truncate mb-0.5">{project.name}</h3>
                        <div className="flex items-center gap-2 text-[13px] text-gray-500 font-medium">
                          <span className="truncate">{project.clientName || "Chưa có khách hàng"}</span>
                          <span className="w-1 h-1 bg-gray-300 rounded-full shrink-0"></span>
                          <span className="text-gray-700 font-semibold font-mono shrink-0">{formatCurrency(project.contractValue)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pl-3 shrink-0">
                      <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wider border ${getStatusColor(project.status)}`}>
                        {getStatusLabel(project.status)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center flex flex-col items-center">
                <FolderOpen className="w-10 h-10 text-gray-300 mb-3" />
                <p className="text-gray-500 font-medium text-sm">Hệ thống chưa có dự án nào.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}