// ==========================================
// TẦNG 0: QUẢN LÝ NGƯỜI DÙNG & QUYỀN (RBAC)
// ==========================================
export type UserRole = 'ADMIN' | 'PM' | 'ENGINEER' | 'ACCOUNTANT' | 'CLIENT';

export interface User {
  id: string; // Map với Firebase Auth UID
  email: string;
  displayName: string;
  role: UserRole;
  avatarUrl?: string;
  department?: string;
  isActive: boolean;
  createdAt: Date | string; // Firestore Timestamp
}

// ==========================================
// TẦNG 1: THÔNG TIN LÕI DỰ ÁN (PROJECT CORE)
// ==========================================
export type ProjectStatus = 
  | 'DRAFT'             // Mới tạo, chưa làm gì
  | 'QUOTING'           // Đang lên báo giá
  | 'PENDING_APPROVAL'  // Chờ khách duyệt báo giá
  | 'IN_PROGRESS'       // Đang thi công
  | 'COMPLETED'         // Đã nghiệm thu
  | 'CANCELLED';        // Hủy

export interface Project {
  id: string;
  code: string; // Ví dụ: PRJ-2026-001
  name: string;
  type: 'VILLA' | 'TOWNHOUSE' | 'INTERIOR' | 'REPAIR';
  
  // Phân quyền trong dự án
  clientId: string; // Reference tới khách hàng
  picUserId: string; // Kỹ sư/PM phụ trách chính
  teamIds: string[]; // Danh sách ID những người được xem/sửa
  
  // Thông tin cốt lõi
  status: ProjectStatus;
  contractValue: number; // Tổng giá trị chốt (cập nhật khi báo giá được duyệt)
  
  // Thời gian
  startDate?: Date | string;
  expectedEndDate?: Date | string;
  actualEndDate?: Date | string;
  createdAt: Date | string;
}

// ==========================================
// TẦNG 2: CÁC MODULE LIÊN KẾT (SUB-COLLECTIONS)
// ==========================================

// 1. Module Báo giá
export interface Quote {
  id: string;
  projectId: string;
  version: number; // v1, v2...
  totalAmount: number;
  status: 'DRAFT' | 'SENT' | 'REJECTED' | 'APPROVED';
  createdBy: string; // User ID
  createdAt: Date | string;
  items: QuoteItem[]; // Có thể tạo thêm Interface QuoteItem chi tiết vật tư
}

// 2. Module Phát sinh (Change Orders) - Cái này ăn tiền nè!
export interface ChangeOrder {
  id: string;
  projectId: string;
  title: string; // VD: "Phát sinh thêm ổ cắm phòng khách"
  description: string;
  addedCost: number; // Số tiền tăng/giảm (+/-)
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedBy: string;
  createdAt: Date | string;
}

// 3. Module Lịch sử (Audit Log)
export interface AuditLog {
  id: string;
  projectId: string;
  userId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT';
  target: 'PROJECT' | 'QUOTE' | 'TASK' | 'FINANCE';
  description: string; // VD: "Kỹ sư A vừa cập nhật trạng thái báo giá V2 thành Approved"
  timestamp: Date | string;
}