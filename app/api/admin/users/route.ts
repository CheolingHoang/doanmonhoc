import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase/admin';

// ĐỔI MẬT KHẨU (PUT)
export async function PUT(req: Request) {
  try {
    const { uid, password } = await req.json();
    if (!uid || !password) return NextResponse.json({ error: 'Thiếu tham số' }, { status: 400 });

    await adminAuth.updateUser(uid, { password });
    return NextResponse.json({ success: true, message: 'Đã đổi mật khẩu' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// XÓA TÀI KHOẢN AUTH (DELETE)
export async function DELETE(req: Request) {
  try {
    const { uid } = await req.json();
    if (!uid) return NextResponse.json({ error: 'Thiếu UID' }, { status: 400 });

    await adminAuth.deleteUser(uid);
    return NextResponse.json({ success: true, message: 'Đã xóa Auth user' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}