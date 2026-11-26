import { useState } from 'react';
import { AlertTriangle, Clock, CheckCircle2, UserCheck, Package } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { DeptBadge, PriorityBadge, StatusBadge } from '../components/ui/Badge';
import { isWorkOrderOverdue, isWorkOrderUnassigned } from '../store/storage';
import Modal from '../components/ui/Modal';
import WorkOrderDetail from '../components/WorkOrderDetail';

export default function AdminWorkers() {
  const { state, dispatch, assignWorker } = useApp();
  const { success } = useToast();
  const [selectedWoId, setSelectedWoId] = useState<string | null>(null);
  const [assignChoice, setAssignChoice] = useState<Record<string, string>>({});

  const workers = state.users.filter((u) => u.role === 'worker');
  const unassignedOrders = state.workOrders.filter(isWorkOrderUnassigned);
  const overdueOrders = state.workOrders.filter(isWorkOrderOverdue);

  const pendingResourceRequests = state.workOrders.flatMap((wo) =>
    (wo.resourceRequests ?? [])
      .filter((rr) => rr.status === 'requested')
      .map((rr) => ({ wo, rr })),
  );

  const handleAssign = (woId: string) => {
    const workerId = assignChoice[woId];
    if (!workerId) return;
    assignWorker(woId, workerId, 'Ajay Nehra');
    success('Worker Assigned', `Work order ${woId} assigned successfully.`);
  };

  const handleApproveResource = (woId: string, rrId: string) => {
    const wo = state.workOrders.find((w) => w.id === woId);
    if (!wo) return;
    dispatch({
      type: 'UPDATE_WORK_ORDER',
      payload: {
        id: woId,
        resourceRequests: (wo.resourceRequests ?? []).map((r) =>
          r.id === rrId ? { ...r, status: 'approved' as const } : r,
        ),
      },
    });
    success('Resource Approved', `Approved material request on ${woId}.`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Workers & Routing Oversight</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Monitor technician workload across departments, assign unassigned complaints, and resolve overdue items.
        </p>
      </div>

      {/* Worker Performance Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {workers.map((w) => {
          const tasks = state.workOrders.filter((wo) => wo.assignedWorkerId === w.id);
          const active = tasks.filter((t) => ['assigned', 'accepted', 'in_progress', 'on_hold'].includes(t.status)).length;
          const completed = tasks.filter((t) => t.status === 'completed').length;
          const overdue = tasks.filter(isWorkOrderOverdue).length;
          const rate = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

          return (
            <div key={w.id} className="surface-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold text-[var(--text-primary)]">{w.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{w.email}</p>
                </div>
                {w.department && <DeptBadge dept={w.department} />}
              </div>

              <div className="grid grid-cols-4 gap-2 text-center pt-1">
                <div className="surface-subtle p-2">
                  <p className="font-display text-base font-bold text-[var(--text-primary)]">{tasks.length}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">Total</p>
                </div>
                <div className="surface-subtle p-2">
                  <p className="font-display text-base font-bold text-[var(--accent-primary)]">{active}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">Active</p>
                </div>
                <div className="surface-subtle p-2">
                  <p className="font-display text-base font-bold text-[#3C8967] dark:text-[#62B18C]">{completed}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">Done</p>
                </div>
                <div className="surface-subtle p-2">
                  <p className={`font-display text-base font-bold ${overdue > 0 ? 'text-[#C65C55]' : 'text-[var(--text-muted)]'}`}>
                    {overdue}
                  </p>
                  <p className="text-[10px] text-[var(--text-secondary)]">Overdue</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-subtle)] text-xs">
                <span className="text-[var(--text-secondary)]">Completion: <strong className="text-[var(--text-primary)]">{rate}%</strong></span>
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_WORKER_AVAILABILITY', payload: w.id })}
                  className={`badge cursor-pointer border ${
                    w.available !== false
                      ? 'bg-[#3C8967]/12 text-[#276348] dark:text-[#6CC49D] border-[#3C8967]/30'
                      : 'bg-[#C65C55]/12 text-[#A7443E] dark:text-[#E88C86] border-[#C65C55]/30'
                  }`}
                >
                  {w.available !== false ? 'Available' : 'Unavailable'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unassigned Work Orders */}
      <div className="surface-card p-5 space-y-4">
        <h3 className="font-display font-semibold text-sm text-[var(--text-primary)] flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#D49A45]" />
          Unassigned Complaints Queue ({unassignedOrders.length})
        </h3>
        {unassignedOrders.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4 text-center">All active work orders are assigned to workers.</p>
        ) : (
          <div className="space-y-3">
            {unassignedOrders.map((wo) => (
              <div key={wo.id} className="p-4 rounded-xl bg-[#D49A45]/10 border border-[#D49A45]/30 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">{wo.id}</span>
                    <PriorityBadge priority={wo.priority} />
                    <DeptBadge dept={wo.department} />
                    <StatusBadge status={wo.status} />
                  </div>
                  <p className="font-medium text-sm text-[var(--text-primary)]">{wo.issue}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {wo.location || 'Location unspecified'} · Reported by {wo.submittedByName}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={assignChoice[wo.id] ?? ''}
                    onChange={(e) => setAssignChoice((prev) => ({ ...prev, [wo.id]: e.target.value }))}
                    className="select text-xs w-52"
                  >
                    <option value="">Select Technician...</option>
                    {workers.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.department}){w.available === false ? ' [Unavailable]' : ''}
                      </option>
                    ))}
                  </select>
                  <button onClick={() => handleAssign(wo.id)} disabled={!assignChoice[wo.id]} className="btn-primary text-xs">
                    Assign
                  </button>
                  <button onClick={() => setSelectedWoId(wo.id)} className="btn-secondary text-xs">
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overdue & Resource Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="surface-card p-5 space-y-3">
          <h3 className="font-display font-semibold text-sm text-[var(--text-primary)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#C65C55]" />
            Overdue Complaints ({overdueOrders.length})
          </h3>
          {overdueOrders.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">No overdue work orders.</p>
          ) : (
            overdueOrders.map((wo) => (
              <div key={wo.id} className="p-3 rounded-lg bg-[#C65C55]/8 border border-[#C65C55]/25 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">{wo.id}</span>
                    <PriorityBadge priority={wo.priority} />
                    <AlertTriangle className="w-3.5 h-3.5 text-[#C65C55]" />
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">{wo.issue}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Assigned: {wo.assignedTo ?? 'Unassigned'} · Due {wo.dueAt ? new Date(wo.dueAt).toLocaleString() : ''}
                  </p>
                </div>
                <button onClick={() => setSelectedWoId(wo.id)} className="btn-secondary text-xs flex-shrink-0">Manage</button>
              </div>
            ))
          )}
        </div>

        <div className="surface-card p-5 space-y-3">
          <h3 className="font-display font-semibold text-sm text-[var(--text-primary)] flex items-center gap-2">
            <Package className="w-4 h-4 text-[var(--accent-primary)]" />
            Technician Resource Requests ({pendingResourceRequests.length})
          </h3>
          {pendingResourceRequests.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">No pending material requests.</p>
          ) : (
            pendingResourceRequests.map(({ wo, rr }) => (
              <div key={rr.id} className="surface-subtle p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {rr.quantity ? `${rr.quantity}× ` : ''}{rr.item}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {wo.id} · Requested by {rr.requestedBy} {rr.note ? `— ${rr.note}` : ''}
                  </p>
                </div>
                <button onClick={() => handleApproveResource(wo.id, rr.id)} className="btn-primary text-xs flex-shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {selectedWoId && (
        <Modal isOpen={true} onClose={() => setSelectedWoId(null)} title={`Work Order — ${selectedWoId}`} size="2xl">
          <WorkOrderDetail workOrderId={selectedWoId} onClose={() => setSelectedWoId(null)} />
        </Modal>
      )}
    </div>
  );
}
