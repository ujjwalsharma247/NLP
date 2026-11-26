import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import type {
  AppState, Report, WorkOrder, Feedback, AppSettings, WorkOrderStatus,
  CorrectionHistoryEntry, StatusHistoryEntry, AppNotification, UserRole,
  ProgressNote, ResourceRequest, CompletionEvidence, ClarificationReply
} from '../types';
import {
  loadState, saveState, getDefaultState, generateId, findAvailableWorkerForDepartment
} from '../store/storage';
import { loadDemoData } from '../data/demoData';

type Action =
  | { type: 'LOAD_STATE'; payload: AppState }
  | { type: 'ADD_REPORT'; payload: Report }
  | { type: 'UPDATE_REPORT'; payload: Partial<Report> & { id: string } }
  | { type: 'ADD_WORK_ORDER'; payload: WorkOrder }
  | { type: 'UPDATE_WORK_ORDER'; payload: Partial<WorkOrder> & { id: string } }
  | { type: 'ADD_FEEDBACK'; payload: Feedback }
  | { type: 'ADD_NOTIFICATION'; payload: AppNotification }
  | { type: 'MARK_NOTIFICATION_READ'; payload: string }
  | { type: 'MARK_ALL_NOTIFICATIONS_READ'; payload: { userId: string; role: UserRole } }
  | { type: 'TOGGLE_WORKER_AVAILABILITY'; payload: string }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'LOAD_DEMO_DATA' }
  | { type: 'RESET_DATA' };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOAD_STATE':
      return action.payload;
    case 'ADD_REPORT':
      return { ...state, reports: [action.payload, ...state.reports] };
    case 'UPDATE_REPORT':
      return {
        ...state,
        reports: state.reports.map((r) =>
          r.id === action.payload.id ? { ...r, ...action.payload } : r,
        ),
      };
    case 'ADD_WORK_ORDER':
      return { ...state, workOrders: [action.payload, ...state.workOrders] };
    case 'UPDATE_WORK_ORDER':
      return {
        ...state,
        workOrders: state.workOrders.map((wo) =>
          wo.id === action.payload.id ? { ...wo, ...action.payload, updatedAt: new Date().toISOString() } : wo,
        ),
      };
    case 'ADD_FEEDBACK':
      return { ...state, feedback: [action.payload, ...state.feedback] };
    case 'ADD_NOTIFICATION':
      return { ...state, notifications: [action.payload, ...state.notifications].slice(0, 100) };
    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) => (n.id === action.payload ? { ...n, read: true } : n)),
      };
    case 'MARK_ALL_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.targetUserId === action.payload.userId || (!n.targetUserId && n.targetRole === action.payload.role)
            ? { ...n, read: true }
            : n,
        ),
      };
    case 'TOGGLE_WORKER_AVAILABILITY':
      return {
        ...state,
        users: state.users.map((u) =>
          u.id === action.payload ? { ...u, available: u.available === false ? true : false } : u,
        ),
      };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'LOAD_DEMO_DATA':
      return loadDemoData(state);
    case 'RESET_DATA':
      return { ...getDefaultState(), users: state.users, settings: state.settings };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  addReport: (report: Omit<Report, 'id' | 'createdAt'>) => Report;
  addWorkOrder: (
    wo: Omit<WorkOrder, 'id' | 'createdAt' | 'updatedAt' | 'statusHistory' | 'correctionHistory'>,
    autoRoute?: boolean,
  ) => WorkOrder;
  updateWorkOrderStatus: (id: string, status: WorkOrderStatus, note?: string, changedBy?: string) => void;
  assignWorker: (workOrderId: string, workerId: string, changedBy?: string) => void;
  addProgressNote: (workOrderId: string, note: string, authorName: string, authorRole: UserRole) => void;
  addResourceRequest: (workOrderId: string, item: string, quantity: string, note: string, requestedBy: string) => void;
  addCompletionEvidence: (workOrderId: string, fileName: string, dataUrl: string | undefined, caption: string, uploadedBy: string) => void;
  addClarificationReply: (workOrderId: string, message: string, authorName: string, authorRole: UserRole) => void;
  addCorrection: (workOrderId: string, correction: Omit<CorrectionHistoryEntry, 'changedAt'>) => void;
  addFeedback: (fb: Omit<Feedback, 'id' | 'createdAt'>) => void;
  notify: (notif: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => void;
  loadDemoData: () => void;
  resetData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => {
    const loaded = loadState();
    return loaded.demoDataLoaded ? loaded : loadDemoData(loaded);
  });

  useEffect(() => {
    saveState(state);
  }, [state]);

  const notify = useCallback((notif: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => {
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: {
        ...notif,
        id: generateId('NTF'),
        read: false,
        createdAt: new Date().toISOString(),
      },
    });
  }, []);

  const addReport = useCallback((report: Omit<Report, 'id' | 'createdAt'>): Report => {
    const full: Report = {
      ...report,
      id: generateId('RPT'),
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_REPORT', payload: full });
    return full;
  }, []);

  const addWorkOrder = useCallback(
    (
      wo: Omit<WorkOrder, 'id' | 'createdAt' | 'updatedAt' | 'statusHistory' | 'correctionHistory'>,
      autoRoute = true,
    ): WorkOrder => {
      const now = new Date().toISOString();
      const dueHours = wo.priority === 'critical' ? 4 : wo.priority === 'high' ? 24 : wo.priority === 'medium' ? 48 : 72;
      const dueAt = new Date(Date.now() + dueHours * 3600 * 1000).toISOString();

      const matchedWorker = autoRoute
        ? findAvailableWorkerForDepartment(state.users, wo.department)
        : undefined;

      const history: StatusHistoryEntry[] = [
        { status: 'pending_verification', changedAt: now, note: 'Auto-generated by NLP Engine' },
      ];

      let finalStatus: WorkOrderStatus = wo.status;
      let assignedWorkerId = wo.assignedWorkerId;
      let assignedTo = wo.assignedTo;

      if (autoRoute && matchedWorker) {
        finalStatus = 'assigned';
        assignedWorkerId = matchedWorker.id;
        assignedTo = matchedWorker.name;
        history.push({
          status: 'assigned',
          changedAt: now,
          changedBy: 'Auto-Router',
          note: `Auto-routed to ${matchedWorker.name} (${matchedWorker.department})`,
        });
      } else if (autoRoute && !matchedWorker) {
        finalStatus = 'pending_verification';
        assignedWorkerId = undefined;
        assignedTo = undefined;
        history[0].note = `Unassigned – no available worker in ${wo.department}; admin notified`;
      }

      const id = generateId('WO');
      const full: WorkOrder = {
        ...wo,
        id,
        status: finalStatus,
        assignedWorkerId,
        assignedTo,
        dueAt,
        createdAt: now,
        updatedAt: now,
        statusHistory: history,
        correctionHistory: [],
      };
      dispatch({ type: 'ADD_WORK_ORDER', payload: full });

      // Dispatch synchronized role notifications
      if (matchedWorker) {
        notify({
          targetRole: 'worker',
          targetUserId: matchedWorker.id,
          title: `New ${wo.department} Task Assigned`,
          message: `${id}: ${wo.issue}${wo.location ? ` at ${wo.location}` : ''}`,
          workOrderId: id,
          reportId: wo.reportId,
        });
        notify({
          targetRole: 'admin',
          title: `New ${wo.submittedByRole} Complaint Routed`,
          message: `${id} (${wo.issue}) auto-assigned to ${matchedWorker.name}`,
          workOrderId: id,
          reportId: wo.reportId,
        });
      } else {
        notify({
          targetRole: 'admin',
          title: 'Unassigned Work Order Requires Action',
          message: `${id} (${wo.issue} · ${wo.department}) has no available worker.`,
          workOrderId: id,
          reportId: wo.reportId,
        });
      }

      return full;
    },
    [state.users, notify],
  );

  const updateWorkOrderStatus = useCallback(
    (id: string, status: WorkOrderStatus, note?: string, changedBy?: string) => {
      const wo = state.workOrders.find((w) => w.id === id);
      if (!wo) return;
      const now = new Date().toISOString();
      const entry: StatusHistoryEntry = { status, changedAt: now, changedBy, note };
      const extra: Partial<WorkOrder> = {};
      if (status === 'accepted' && !wo.acceptedAt) extra.acceptedAt = now;
      if (status === 'in_progress' && !wo.startedAt) extra.startedAt = now;
      if (status === 'completed') extra.completedAt = now;

      dispatch({
        type: 'UPDATE_WORK_ORDER',
        payload: { id, status, ...extra, statusHistory: [...wo.statusHistory, entry] },
      });

      // Notify complainant & admin on status transition
      notify({
        targetRole: wo.submittedByRole,
        targetUserId: wo.submittedByUserId,
        title: `Complaint ${id} Updated`,
        message: `${wo.issue} is now "${status.replace(/_/g, ' ')}"${note ? ` — ${note}` : ''}`,
        workOrderId: id,
        reportId: wo.reportId,
      });
      notify({
        targetRole: 'admin',
        title: `${id} → ${status.replace(/_/g, ' ')}`,
        message: `${changedBy || 'System'} updated ${wo.issue}`,
        workOrderId: id,
        reportId: wo.reportId,
      });
    },
    [state.workOrders, notify],
  );

  const assignWorker = useCallback(
    (workOrderId: string, workerId: string, changedBy = 'Ajay Nehra') => {
      const wo = state.workOrders.find((w) => w.id === workOrderId);
      const worker = state.users.find((u) => u.id === workerId && u.role === 'worker');
      if (!wo || !worker) return;
      const now = new Date().toISOString();
      const nextStatus: WorkOrderStatus = wo.status === 'completed' || wo.status === 'rejected' ? wo.status : 'assigned';
      const entry: StatusHistoryEntry = {
        status: nextStatus,
        changedAt: now,
        changedBy,
        note: `Assigned to ${worker.name} (${worker.department})`,
      };
      dispatch({
        type: 'UPDATE_WORK_ORDER',
        payload: {
          id: workOrderId,
          assignedWorkerId: worker.id,
          assignedTo: worker.name,
          department: worker.department ?? wo.department,
          status: nextStatus,
          statusHistory: [...wo.statusHistory, entry],
        },
      });
      notify({
        targetRole: 'worker',
        targetUserId: worker.id,
        title: 'Task Assigned to You',
        message: `${workOrderId}: ${wo.issue}${wo.location ? ` at ${wo.location}` : ''}`,
        workOrderId,
        reportId: wo.reportId,
      });
      notify({
        targetRole: wo.submittedByRole,
        targetUserId: wo.submittedByUserId,
        title: 'Technician Assigned',
        message: `${worker.name} (${worker.department}) has been assigned to ${workOrderId}.`,
        workOrderId,
        reportId: wo.reportId,
      });
    },
    [state.workOrders, state.users, notify],
  );

  const addProgressNote = useCallback(
    (workOrderId: string, note: string, authorName: string, authorRole: UserRole) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId);
      if (!wo || !note.trim()) return;
      const entry: ProgressNote = {
        id: generateId('PN'),
        note: note.trim(),
        authorName,
        authorRole,
        createdAt: new Date().toISOString(),
      };
      dispatch({
        type: 'UPDATE_WORK_ORDER',
        payload: { id: workOrderId, progressNotes: [...(wo.progressNotes ?? []), entry] },
      });
      notify({
        targetRole: wo.submittedByRole,
        targetUserId: wo.submittedByUserId,
        title: `Progress Note on ${workOrderId}`,
        message: `${authorName}: ${note.trim()}`,
        workOrderId,
      });
    },
    [state.workOrders, notify],
  );

  const addResourceRequest = useCallback(
    (workOrderId: string, item: string, quantity: string, note: string, requestedBy: string) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId);
      if (!wo || !item.trim()) return;
      const entry: ResourceRequest = {
        id: generateId('RR'),
        item: item.trim(),
        quantity: quantity.trim() || undefined,
        note: note.trim() || undefined,
        status: 'requested',
        requestedBy,
        createdAt: new Date().toISOString(),
      };
      dispatch({
        type: 'UPDATE_WORK_ORDER',
        payload: { id: workOrderId, resourceRequests: [...(wo.resourceRequests ?? []), entry] },
      });
      notify({
        targetRole: 'admin',
        title: `Resource Requested (${workOrderId})`,
        message: `${requestedBy} requested ${quantity ? `${quantity}× ` : ''}${item.trim()}`,
        workOrderId,
      });
    },
    [state.workOrders, notify],
  );

  const addCompletionEvidence = useCallback(
    (workOrderId: string, fileName: string, dataUrl: string | undefined, caption: string, uploadedBy: string) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId);
      if (!wo) return;
      const entry: CompletionEvidence = {
        id: generateId('EV'),
        fileName,
        dataUrl,
        caption: caption.trim() || undefined,
        uploadedBy,
        uploadedAt: new Date().toISOString(),
      };
      dispatch({
        type: 'UPDATE_WORK_ORDER',
        payload: { id: workOrderId, completionEvidence: [...(wo.completionEvidence ?? []), entry] },
      });
    },
    [state.workOrders],
  );

  const addClarificationReply = useCallback(
    (workOrderId: string, message: string, authorName: string, authorRole: UserRole) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId);
      if (!wo || !message.trim()) return;
      const entry: ClarificationReply = {
        id: generateId('CR'),
        message: message.trim(),
        authorName,
        authorRole,
        createdAt: new Date().toISOString(),
      };
      dispatch({
        type: 'UPDATE_WORK_ORDER',
        payload: {
          id: workOrderId,
          clarificationReplies: [...(wo.clarificationReplies ?? []), entry],
          clarificationRequested: false,
          flaggedForReview: false,
        },
      });
      if (wo.assignedWorkerId) {
        notify({
          targetRole: 'worker',
          targetUserId: wo.assignedWorkerId,
          title: `Clarification Provided (${workOrderId})`,
          message: `${authorName}: ${message.trim()}`,
          workOrderId,
        });
      }
      notify({
        targetRole: 'admin',
        title: `Clarification Provided (${workOrderId})`,
        message: `${authorName}: ${message.trim()}`,
        workOrderId,
      });
    },
    [state.workOrders, notify],
  );

  const addCorrection = useCallback(
    (workOrderId: string, correction: Omit<CorrectionHistoryEntry, 'changedAt'>) => {
      const wo = state.workOrders.find((w) => w.id === workOrderId);
      if (!wo) return;
      const entry: CorrectionHistoryEntry = { ...correction, changedAt: new Date().toISOString() };
      const update: Partial<WorkOrder> & { id: string } = {
        id: workOrderId,
        correctionHistory: [...wo.correctionHistory, entry],
      };
      (update as Record<string, unknown>)[correction.field] = correction.newValue;
      dispatch({ type: 'UPDATE_WORK_ORDER', payload: update });
    },
    [state.workOrders],
  );

  const addFeedback = useCallback((fb: Omit<Feedback, 'id' | 'createdAt'>) => {
    const full: Feedback = { ...fb, id: generateId('FB'), createdAt: new Date().toISOString() };
    dispatch({ type: 'ADD_FEEDBACK', payload: full });
  }, []);

  const handleLoadDemoData = useCallback(() => {
    dispatch({ type: 'LOAD_DEMO_DATA' });
  }, []);

  const resetData = useCallback(() => {
    dispatch({ type: 'RESET_DATA' });
  }, []);

  return (
    <AppContext.Provider
      value={{
        state,
        dispatch,
        addReport,
        addWorkOrder,
        updateWorkOrderStatus,
        assignWorker,
        addProgressNote,
        addResourceRequest,
        addCompletionEvidence,
        addClarificationReply,
        addCorrection,
        addFeedback,
        notify,
        loadDemoData: handleLoadDemoData,
        resetData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
