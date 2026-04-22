import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  // Giả sử bạn lưu token đăng nhập của Firebase vào cookie tên là 'session'
  const sessionCookie = request.cookies.get('session')?.value;
  const { pathname } = request.nextUrl;

  // 1. Xử lý đường dẫn gốc (localhost:3000/)
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // 2. Bảo vệ trang /dashboard
  if (pathname.startsWith('/dashboard') && !sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 3. Chặn người dùng đã đăng nhập quay lại trang /login
  if (pathname.startsWith('/login') && sessionCookie) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

// Chỉ định những route nào proxy này sẽ chạy qua
export const config = {
  matcher: ['/', '/dashboard/:path*', '/login'],
};