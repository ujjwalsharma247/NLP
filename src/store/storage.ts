import type { AppState, Report, WorkOrder, User, Department } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { DEMO_USERS } from '../data/demoUsers';

const STORAGE_KEY = 'voice2work_state';
const AUTH_STORAGE_KEY = 'voice2work_auth_user_id';

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const reports = Array.isArray(parsed.reports) ? parsed.reports : [];
    const workOrders = Array.isArray(parsed.workOrders) ? parsed.workOrders : [];
    const users = Array.isArray(parsed.users) ? parsed.users : [];
    const hasLegacySchema =
      reports.some((r) => !r.submittedByUserId) ||
      workOrders.some((w) => !w.submittedByUserId) ||
      users.some((u) => u.email === 'student@voice2work.com') ||
      !users.some((u) => u.email === 'yash@voice2work.com' && u.name === 'Yash Raj Ravi') ||
      !users.some((u) => u.email === 'admin@voice2work.com' && u.name === 'Ajay Nehra');
    if (hasLegacySchema) {
      return getDefaultState();
    }
    return {
      users: parsed.users && parsed.users.length > 0 ? parsed.users : DEMO_USERS,
      reports,
      workOrders,
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      demoDataLoaded: Boolean(parsed.demoDataLoaded),
    };
  } catch {
    return getDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state to localStorage', e);
  }
}

export function loadAuthUserId(): string | null {
  try {
    return localStorage.getItem(AUTH_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveAuthUserId(userId: string | null): void {
  try {
    if (userId) localStorage.setItem(AUTH_STORAGE_KEY, userId);
    else localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getDefaultState(): AppState {
  return {
    users: [...DEMO_USERS],
    reports: [],
    workOrders: [],
    feedback: [],
    notifications: [],
    settings: { ...DEFAULT_SETTINGS },
    demoDataLoaded: false,
  };
}

export function findAvailableWorkerForDepartment(users: User[], department: Department): User | undefined {
  return users.find(
    (u) => u.role === 'worker' && u.department === department && u.available !== false,
  );
}

export function isWorkOrderOverdue(wo: WorkOrder): boolean {
  if (!wo.dueAt || wo.status === 'completed' || wo.status === 'rejected') return false;
  return new Date(wo.dueAt).getTime() < Date.now();
}

export function isWorkOrderUnassigned(wo: WorkOrder): boolean {
  return !wo.assignedWorkerId && wo.status !== 'completed' && wo.status !== 'rejected';
}

export function exportToCSV(data: Record<string, unknown>[], filename: string): void {
  if (!data.length) return;
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map((row) =>
      headers
        .map((h) => {
          const val = row[h];
          const str = val == null ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(','),
    ),
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateId(prefix: string): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

export function getReportById(state: AppState, id: string): Report | undefined {
  return state.reports.find((r) => r.id === id);
}

export function getWorkOrderById(state: AppState, id: string): WorkOrder | undefined {
  return state.workOrders.find((wo) => wo.id === id);
}

export function getWorkOrdersByReportId(state: AppState, reportId: string): WorkOrder[] {
  return state.workOrders.filter((wo) => wo.reportId === reportId);
}

export function getDashboardMetrics(state: AppState) {
  const { reports, workOrders } = state;
  return {
    totalReports: reports.length,
    totalWorkOrders: workOrders.length,
    pendingVerification: workOrders.filter((wo) => wo.status === 'pending_verification').length,
    assigned: workOrders.filter((wo) => wo.status === 'assigned').length,
    accepted: workOrders.filter((wo) => wo.status === 'accepted').length,
    inProgress: workOrders.filter((wo) => wo.status === 'in_progress').length,
    completed: workOrders.filter((wo) => wo.status === 'completed').length,
    highPriority: workOrders.filter((wo) => wo.priority === 'high' || wo.priority === 'critical').length,
    critical: workOrders.filter((wo) => wo.priority === 'critical').length,
    duplicates: workOrders.filter((wo) => wo.duplicateMatches.length > 0).length,
    lowConfidence: workOrders.filter((wo) => wo.confidence < state.settings.confidenceThreshold).length,
    flaggedForReview: workOrders.filter((wo) => wo.flaggedForReview).length,
    unassigned: workOrders.filter(isWorkOrderUnassigned).length,
    overdue: workOrders.filter(isWorkOrderOverdue).length,
  };
}

export function getDepartmentDistribution(state: AppState): Record<string, number> {
  const dist: Record<string, number> = {};
  for (const wo of state.workOrders) {
    dist[wo.department] = (dist[wo.department] ?? 0) + 1;
  }
  return dist;
}

export function getCategoryDistribution(state: AppState): Record<string, number> {
  const dist: Record<string, number> = {};
  for (const wo of state.workOrders) {
    dist[wo.category] = (dist[wo.category] ?? 0) + 1;
  }
  return dist;
}

export function getStatusDistribution(state: AppState): Record<string, number> {
  const dist: Record<string, number> = {};
  for (const wo of state.workOrders) {
    dist[wo.status] = (dist[wo.status] ?? 0) + 1;
  }
  return dist;
}

export function getPriorityDistribution(state: AppState): Record<string, number> {
  const dist: Record<string, number> = {};
  for (const wo of state.workOrders) {
    dist[wo.priority] = (dist[wo.priority] ?? 0) + 1;
  }
  return dist;
}

export function getReportsOverTime(state: AppState): { date: string; count: number }[] {
  const counts: Record<string, number> = {};
  for (const r of state.reports) {
    const date = r.createdAt.substring(0, 10);
    counts[date] = (counts[date] ?? 0) + 1;
  }
  return Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}

export function getLocationDistribution(state: AppState): { location: string; count: number }[] {
  const dist: Record<string, number> = {};
  for (const wo of state.workOrders) {
    if (wo.location) {
      dist[wo.location] = (dist[wo.location] ?? 0) + 1;
    }
  }
  return Object.entries(dist)
    .sort(([, a], [, b]) => b - a)
    .map(([location, count]) => ({ location, count }));
}

export function getAverageConfidence(state: AppState): number {
  if (!state.workOrders.length) return 0;
  const total = state.workOrders.reduce((sum, wo) => sum + wo.confidence, 0);
  return Math.round(total / state.workOrders.length);
}

export function getCompletionRate(state: AppState): number {
  if (!state.workOrders.length) return 0;
  const completed = state.workOrders.filter((wo) => wo.status === 'completed').length;
  return Math.round((completed / state.workOrders.length) * 100);
}
