import type { Metadata } from "next";
// 1. Import font Inter từ kho của Next.js
import { Inter } from "next/font/google";
import "./globals.css";

// 2. Cấu hình font Inter (BẮT BUỘC phải có subset 'vietnamese' để không bị lỗi dấu)
const inter = Inter({ 
  subsets: ["vietnamese"], // Hỗ trợ tiếng Việt trọn vẹn
  display: "swap",
  variable: "--font-inter", // Tạo biến CSS để dùng trong Tailwind
});

export const metadata: Metadata = {
  title: "Cheoling System | Quản lý dự án xây dựng",
  description: "Hệ thống quản lý báo giá và tiến độ",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={inter.variable}>
      {/* 3. Thêm class "antialiased" vào thẻ body 
        Đây là bí quyết cực kỳ quan trọng để font chữ sắc nét, 
        mịn màng giống hệ điều hành macOS nhất!
      */}
      <body className="font-sans antialiased text-black bg-[#F2F2F7] selection:bg-blue-200">
        {children}
      </body>
    </html>
  );
}