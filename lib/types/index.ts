export type UserRole = 'ADMIN' | 'PM' | 'ENGINEER' | 'ACCOUNTANT' | 'CLIENT';

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  avatarUrl?: string;
  department?: string;
  isActive: boolean;
  createdAt: Date | string;
}

export type ProjectStatus = 
  | 'DRAFT'
  | 'QUOTING'
  | 'PENDING_APPROVAL'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface Project {
  id: string;
  code: string;
  name: string;
  type: 'VILLA' | 'TOWNHOUSE' | 'INTERIOR' | 'REPAIR';
  clientId: string;
  picUserId: string;
  teamIds: string[];
  status: ProjectStatus;
  contractValue: number;
  startDate?: Date | string;
  expectedEndDate?: Date | string;
  actualEndDate?: Date | string;
  createdAt: Date | string;
}

export interface QuoteItem {
  id: string;
  description: string;   
  unit: string;       
  quantity: number;    
  materialPrice: number;
  laborPrice: number;   
  note?: string;        
  isModified?: boolean;  
}

export interface ChangeOrder {
  id: string;
  projectId: string;
  title: string;
  description: string;
  addedCost: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedBy: string;
  createdAt: Date | string;
}

export interface AuditLog {
  id: string;
  projectId: string;
  userId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT';
  target: 'PROJECT' | 'QUOTE' | 'TASK' | 'FINANCE';
  description: string;
  timestamp: Date | string;
}