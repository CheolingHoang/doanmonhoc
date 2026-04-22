"use client";

import { usePermissions } from "@/hooks/usePermissions";
import { usePathname } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { userRole, allowedPages, isLoading } = usePermissions();

  // 1. Hiển thị màn hình chờ khi đang check quyền từ Firebase
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  // 2. Logic kiểm tra quyền truy cập
  const isDashboardRoot = pathname === "/dashboard";
  const isAdmin = userRole?.toUpperCase() === "ADMIN";
  // Kiểm tra xem đường dẫn hiện tại có nằm trong danh sách được phép không 
  // (Dùng startsWith để nếu vào trang con như /dashboard/projects/123 thì vẫn được qua)
  const hasPageAccess = allowedPages.some(page => pathname.startsWith(page));

  const canAccess = isDashboardRoot || isAdmin || hasPageAccess;

  // 3. Nếu không có quyền -> Chặn lại và hiện giao diện từ chối
  if (!canAccess) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[80vh] p-4">
        <div className="bg-white/60 backdrop-blur-xl p-8 rounded-[2rem] border border-red-100 shadow-sm flex flex-col items-center text-center max-w-md">
          <ShieldAlert size={64} className="text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Truy cập bị từ chối</h2>
          <p className="text-slate-500 font-medium">
            Bạn chưa được cấp quyền để xem phân hệ này. Vui lòng liên hệ Giám đốc hệ thống để được hỗ trợ.
          </p>
        </div>
      </div>
    );
  }

  // 4. Nếu có quyền -> Cho phép render nội dung trang web bình thường
  return <>{children}</>;
}