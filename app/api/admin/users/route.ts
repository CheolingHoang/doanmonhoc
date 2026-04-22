import { NextResponse } from 'next/server';
import * as admin from 'firebase-admin';

// Khởi tạo Firebase Admin (Chìa khóa vạn năng)
// Lưu ý: Trong thực tế bạn cần bỏ thông tin Service Account vào file .env
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL, // Lấy từ Firebase Service Account
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'), // Lấy từ Firebase Service Account
    }),
  });
}

// 1. API XÓA TÀI KHOẢN (DELETE)
export async function DELETE(request: Request) {
  try {
    const { uid } = await request.json();

    if (!uid) {
      return NextResponse.json({ error: 'Thiếu UID của người dùng' }, { status: 400 });
    }

    // Dùng quyền Admin xóa thẳng tài khoản Auth
    await admin.auth().deleteUser(uid);

    return NextResponse.json({ message: 'Đã xóa tài khoản Auth thành công' }, { status: 200 });
  } catch (error: any) {
    console.error('Lỗi khi xóa user:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. API ĐỔI MẬT KHẨU (PUT)
export async function PUT(request: Request) {
  try {
    const { uid, password } = await request.json();

    if (!uid || !password) {
      return NextResponse.json({ error: 'Thiếu UID hoặc mật khẩu mới' }, { status: 400 });
    }

    // Dùng quyền Admin ép đổi mật khẩu mà không cần mật khẩu cũ
    await admin.auth().updateUser(uid, {
      password: password,
    });

    return NextResponse.json({ message: 'Đã cập nhật mật khẩu Auth thành công' }, { status: 200 });
  } catch (error: any) {
    console.error('Lỗi khi đổi mật khẩu:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}