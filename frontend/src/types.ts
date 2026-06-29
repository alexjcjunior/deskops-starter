export type Role = 'ADMIN' | 'TECHNICIAN' | 'REQUESTER' | 'MANAGER';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TicketStatus =
  | 'OPEN'
  | 'TRIAGE'
  | 'IN_PROGRESS'
  | 'WAITING_USER'
  | 'WAITING_THIRD_PARTY'
  | 'WAITING_APPROVAL'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Ticket {
  id: string;
  number: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: Priority;
  affectedSystem?: string;
  environment?: string;
  origin?: string;
  requester?: User;
  assignee?: User;
  createdAt: string;
  slaResolutionDueAt?: string;
}

export interface DashboardSummary {
  total: number;
  open: number;
  inProgress: number;
  critical: number;
  waitingUser: number;
  resolved: number;
  slaExpired: number;
}
