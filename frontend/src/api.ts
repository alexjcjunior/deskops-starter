import type { DashboardSummary, Ticket, User } from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export function getToken() {
  return localStorage.getItem('deskops_token');
}

export function setToken(token: string) {
  localStorage.setItem('deskops_token', token);
}

export function clearToken() {
  localStorage.removeItem('deskops_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Erro ao chamar API.');
  }

  return response.json();
}

export async function login(email: string, password: string) {
  return request<{ accessToken: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function getMe() {
  return request<User>('/auth/me');
}

export async function getDashboardSummary() {
  return request<DashboardSummary>('/dashboard/summary');
}

export async function getTickets() {
  return request<Ticket[]>('/tickets');
}

export async function createTicket(input: {
  title: string;
  description: string;
  priority: string;
  type: string;
  environment?: string;
  affectedSystem?: string;
}) {
  return request<Ticket>('/tickets', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateTicketStatus(id: string, status: string) {
  return request<Ticket>(`/tickets/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
