import { useState, useEffect } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export function usePermissions() {
  const [userRole, setUserRole] = useState<string | null>(null);
  const [allowedPages, setAllowedPages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user?.email) {
        const q = query(collection(db, "users"), where("email", "==", user.email));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const userData = snap.docs[0].data();
          setUserRole(userData.role);
          setAllowedPages(userData.allowedPages || []);
        }
      } else {
        setUserRole(null);
        setAllowedPages([]);
      }
      setIsLoading(false);
    });
    return () => unsub();
  }, []);

  // Đã sửa: Dùng userRole?.toUpperCase() để không bị lỗi phân biệt hoa/thường
  const hasAccess = (pageId: string) => {
    if (userRole?.toUpperCase() === "ADMIN") return true; 
    return allowedPages.includes(pageId);  
  };

  return { userRole, allowedPages, hasAccess, isLoading };
}