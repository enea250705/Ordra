import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';

const BASE_URL = `${process.env.EXPO_PUBLIC_DOMAIN ?? ''}/api`;

export interface Document {
  id: string;
  userId?: string | null;
  name: string;
  type?: string | null;
  category?: string | null;
  expiryDate?: string | null;
  renewalDate?: string | null;
  noticePeriodDays?: number | null;
  notes?: string | null;
  aiSummary?: string | null;
  aiFlags?: AIFlag[] | null;
  aiKeyTerms?: KeyTerm[] | null;
  overallRisk?: string | null;
  fileUrl?: string | null;
  uploadedAt?: string | null;
}

export interface Contract {
  id: string;
  userId?: string | null;
  name: string;
  aiSummary?: string | null;
  aiFlags?: AIFlag[] | null;
  aiKeyTerms?: KeyTerm[] | null;
  overallRisk?: string | null;
  fileUrl?: string | null;
  analyzedAt?: string | null;
}

export interface HealthCheckup {
  id: string;
  userId?: string | null;
  checkupType: string;
  lastVisitDate?: string | null;
  recommendedIntervalMonths?: number | null;
  notes?: string | null;
  updatedAt?: string | null;
}

export interface Alert {
  id: string;
  userId?: string | null;
  relatedDocumentId?: string | null;
  relatedCheckupId?: string | null;
  alertType?: string | null;
  message?: string | null;
  isRead?: boolean | null;
  dueDate?: string | null;
  createdAt?: string | null;
}

export interface AIFlag {
  title: string;
  severity: 'low' | 'medium' | 'high';
  quote: string;
  explanation: string;
}

export interface KeyTerm {
  label: string;
  value: string;
}

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// Documents
export function useDocuments() {
  const { userId } = useAuth();
  return useQuery<Document[]>({
    queryKey: ['documents', userId],
    queryFn: () => apiFetch(`/documents?userId=${userId}`),
    enabled: !!userId,
  });
}

export function useCreateDocument() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (data: Partial<Document>) =>
      apiFetch('/documents', { method: 'POST', body: JSON.stringify({ ...data, userId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', userId] }),
  });
}

export function useUpdateDocument() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Document> & { id: string }) =>
      apiFetch(`/documents/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', userId] }),
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/documents/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', userId] }),
  });
}

// Contracts
export function useContracts() {
  const { userId } = useAuth();
  return useQuery<Contract[]>({
    queryKey: ['contracts', userId],
    queryFn: () => apiFetch(`/contracts?userId=${userId}`),
    enabled: !!userId,
  });
}

export function useCreateContract() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (data: Partial<Contract>) =>
      apiFetch('/contracts', { method: 'POST', body: JSON.stringify({ ...data, userId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contracts', userId] }),
  });
}

export function useDeleteContract() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/contracts/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contracts', userId] }),
  });
}

// Health Checkups
export function useHealthCheckups() {
  const { userId } = useAuth();
  return useQuery<HealthCheckup[]>({
    queryKey: ['health-checkups', userId],
    queryFn: () => apiFetch(`/health-checkups?userId=${userId}`),
    enabled: !!userId,
  });
}

export function useCreateHealthCheckup() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (data: Partial<HealthCheckup>) =>
      apiFetch('/health-checkups', { method: 'POST', body: JSON.stringify({ ...data, userId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['health-checkups', userId] }),
  });
}

export function useUpdateHealthCheckup() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<HealthCheckup> & { id: string }) =>
      apiFetch(`/health-checkups/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['health-checkups', userId] }),
  });
}

export function useDeleteHealthCheckup() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/health-checkups/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['health-checkups', userId] }),
  });
}

// Alerts
export function useAlerts() {
  const { userId } = useAuth();
  return useQuery<Alert[]>({
    queryKey: ['alerts', userId],
    queryFn: () => apiFetch(`/alerts?userId=${userId}`),
    enabled: !!userId,
  });
}

export function useMarkAlertRead() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/alerts/${id}/read`, { method: 'PUT' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts', userId] }),
  });
}

export function useMarkAllAlertsRead() {
  const qc = useQueryClient();
  const { userId } = useAuth();
  return useMutation({
    mutationFn: () => apiFetch('/alerts/mark-all-read', { method: 'PUT', body: JSON.stringify({ userId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts', userId] }),
  });
}

// AI Analysis
export async function analyzeDocument(documentId: string, text: string, category?: string) {
  return apiFetch('/ai/analyze-document', {
    method: 'POST',
    body: JSON.stringify({ documentId, text, category }),
  });
}

export async function analyzeContract(contractId: string, text: string) {
  return apiFetch('/ai/analyze-contract', {
    method: 'POST',
    body: JSON.stringify({ contractId, text }),
  });
}

// Score calculation
export function calculateLifeScore(
  docs: Document[],
  contracts: Contract[],
  checkups: HealthCheckup[]
): number {
  const now = new Date();

  // Document score (40%)
  let docScore = 100;
  if (docs.length === 0) {
    docScore = 40;
  } else {
    const expiringSoon = docs.filter(d => {
      if (!d.expiryDate) return false;
      const exp = new Date(d.expiryDate);
      const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return daysLeft < 30;
    }).length;
    docScore = Math.max(0, 100 - (expiringSoon / docs.length) * 100);
  }

  // Health score (35%)
  let healthScore = 100;
  if (checkups.length === 0) {
    healthScore = 40;
  } else {
    const overdueCount = checkups.filter(c => {
      if (!c.lastVisitDate) return true;
      const last = new Date(c.lastVisitDate);
      const interval = (c.recommendedIntervalMonths ?? 12) * 30 * 24 * 60 * 60 * 1000;
      return now.getTime() - last.getTime() > interval;
    }).length;
    healthScore = Math.max(0, 100 - (overdueCount / checkups.length) * 100);
  }

  // Contract score (25%)
  let contractScore = 100;
  if (contracts.length > 0) {
    const highRisk = contracts.filter(c => c.overallRisk === 'high').length;
    contractScore = Math.max(0, 100 - (highRisk / contracts.length) * 80);
  }

  return Math.round(docScore * 0.4 + healthScore * 0.35 + contractScore * 0.25);
}

export function getDaysUntilExpiry(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const now = new Date();
  const exp = new Date(dateStr);
  return Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function getCheckupStatus(checkup: HealthCheckup): 'ok' | 'due-soon' | 'overdue' {
  if (!checkup.lastVisitDate) return 'overdue';
  const last = new Date(checkup.lastVisitDate);
  const now = new Date();
  const intervalMs = (checkup.recommendedIntervalMonths ?? 12) * 30 * 24 * 60 * 60 * 1000;
  const elapsed = now.getTime() - last.getTime();
  const ratio = elapsed / intervalMs;
  if (ratio >= 1) return 'overdue';
  if (ratio >= 0.8) return 'due-soon';
  return 'ok';
}
