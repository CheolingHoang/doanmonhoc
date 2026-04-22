"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase/config"; 
import { Lock, User, AlertCircle, Loader2, Building2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const cleanIdentifier = identifier.trim().toLowerCase();
      const loginEmail = cleanIdentifier.includes("@") 
        ? cleanIdentifier 
        : `${cleanIdentifier}@space.internal`;

      const SECRET_SUFFIX = "@Cheoling2024";
      const finalPassword = password + SECRET_SUFFIX;

      const userCredential = await signInWithEmailAndPassword(auth, loginEmail, finalPassword);
      
      const token = await userCredential.user.getIdToken();
      document.cookie = `session=${token}; path=/; max-age=86400; SameSite=Lax`;
      
      router.push("/dashboard");
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError("Tên đăng nhập hoặc mật khẩu không chính xác!");
      } else {
        setError("Lỗi kết nối máy chủ. Vui lòng thử lại!");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-gray-50 font-sans selection:bg-orange-100 selection:text-orange-900">
      
      <div className="w-full max-w-[400px] p-8 sm:p-10 bg-white border border-gray-100 shadow-sm rounded-2xl">
        
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-gradient-to-tr from-orange-600 to-orange-400 rounded-xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-orange-500/20">
            <Building2 className="text-white w-6 h-6 stroke-[1.5]" />
          </div>
          <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
            Tecton System
          </h1>
          <p className="text-gray-500 text-sm mt-1.5">
            Quản trị Nguồn lực Doanh nghiệp
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 text-red-600 text-sm animate-in fade-in duration-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 stroke-[2]" />
            <p className="font-medium leading-relaxed">{error}</p>
          </div>
        )}

        <form onSubmit={handleCredentialLogin} className="space-y-5">
          <div className="space-y-2">
            <label className="block text-gray-700 text-sm font-medium">
              Định danh
            </label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <User className="w-4.5 h-4.5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
              </div>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Username hoặc Email"
                className="w-full rounded-lg pl-10 pr-4 py-2.5 bg-white border border-gray-200 text-gray-900 text-sm placeholder:text-gray-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-gray-700 text-sm font-medium">
              Mật khẩu
            </label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock className="w-4.5 h-4.5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg pl-10 pr-4 py-2.5 bg-white border border-gray-200 text-gray-900 text-sm placeholder:text-gray-400 focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:pointer-events-none shadow-md shadow-orange-500/20"
          >
            {loading ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : "Truy cập Hệ thống"}
          </button>
        </form>

      </div>
    </div>
  );
}