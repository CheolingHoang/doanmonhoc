"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider 
} from "firebase/auth";
import { auth } from "@/lib/firebase/config"; // Đảm bảo đường dẫn này khớp với file config của bạn
import { Lock, User, AlertCircle, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Xử lý đăng nhập bằng Username / Email
  const handleCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Đồng bộ đuôi "@space.internal" khớp 100% với file SettingsPage
      // Thêm .trim().toLowerCase() để tránh lỗi do người dùng gõ hoa/thường hoặc dư dấu cách
      const cleanIdentifier = identifier.trim().toLowerCase();
      const loginEmail = cleanIdentifier.includes("@") 
        ? cleanIdentifier 
        : `${cleanIdentifier}@space.internal`;

      // ĐÃ SỬA: Áp dụng kỹ thuật độn mật khẩu (phải khớp 100% với file SettingsPage)
      const SECRET_SUFFIX = "@Cheoling2024";
      const finalPassword = password + SECRET_SUFFIX;

      // Truyền mật khẩu đã độn lên Firebase
      await signInWithEmailAndPassword(auth, loginEmail, finalPassword);
      
      // Chuyển hướng vào trang Dashboard sau khi đăng nhập thành công
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Login error:", err);
      // Bắt lỗi cụ thể để báo cho người dùng
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError("Tên đăng nhập hoặc mật khẩu không chính xác!");
      } else {
        setError("Lỗi kết nối máy chủ. Vui lòng thử lại!");
      }
    } finally {
      setLoading(false);
    }
  };

  // Xử lý đăng nhập bằng Google
  const handleGoogleLogin = async () => {
    setError("");
    setGoogleLoading(true);
    const provider = new GoogleAuthProvider();

    try {
      await signInWithPopup(auth, provider);
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Google login error:", err);
      setError("Lỗi đăng nhập Google. Vui lòng thử lại!");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    // Nền Gradient Deep Luxury
    <div className="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-[linear-gradient(135deg,#D4C5B9_0%,#A2C4C6_50%,#D8C3A5_100%)]">
      
      {/* Các khối màu bắt sáng mờ ảo phía sau */}
      <div className="absolute top-1/4 -right-20 w-[30rem] h-[30rem] bg-amber-500/30 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute -bottom-32 -left-20 w-[35rem] h-[35rem] bg-teal-600/30 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Khối Liquid Glass (Kính đục sang trọng) */}
      <div className="relative z-10 w-full max-w-md bg-white/60 backdrop-blur-[32px] border border-white/90 p-8 sm:p-10 rounded-[2.5rem] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,1)]">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-xl shadow-slate-900/20">
            <Lock className="text-white w-8 h-8 stroke-[2.5]" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Cheoling System
          </h1>
          <p className="text-slate-600 text-sm mt-2 font-medium">
            Hệ thống Quản lý Báo giá Xây dựng
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-rose-50/80 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-600 text-sm backdrop-blur-sm shadow-sm animate-in fade-in duration-300">
            <AlertCircle className="w-5 h-5 shrink-0 stroke-[2.5]" />
            <p className="font-bold">{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleCredentialLogin} className="space-y-5">
          <div>
            <label className="block text-slate-700 text-sm font-bold mb-2 ml-1">
              Tên đăng nhập hoặc Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <User className="w-5 h-5 text-slate-400 stroke-[2.5]" />
              </div>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="VD: nhanvien1"
                className="w-full bg-white/50 border border-white/70 rounded-2xl pl-11 pr-4 py-3.5 text-slate-900 font-bold placeholder-slate-400 focus:bg-white/80 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all shadow-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 text-sm font-bold mb-2 ml-1">
              Mật khẩu
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className="w-5 h-5 text-slate-400 stroke-[2.5]" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/50 border border-white/70 rounded-2xl pl-11 pr-4 py-3.5 text-slate-900 font-bold placeholder-slate-400 focus:bg-white/80 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition-all shadow-sm"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full mt-2 py-4 px-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-900/70 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-slate-900/20 hover:-translate-y-0.5 active:scale-95"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Đăng Nhập"
            )}
          </button>
        </form>

        <div className="my-7 flex items-center">
          <div className="flex-1 border-t border-slate-300/60"></div>
          <span className="px-4 text-sm font-bold text-slate-400">Hoặc</span>
          <div className="flex-1 border-t border-slate-300/60"></div>
        </div>

        {/* Google Login Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading || googleLoading}
          className="w-full py-4 px-4 bg-white/60 hover:bg-white/90 border border-white/80 text-slate-800 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-sm active:scale-95"
        >
          {googleLoading ? (
            <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Đăng nhập bằng Google
            </>
          )}
        </button>
      </div>
    </div>
  );
}