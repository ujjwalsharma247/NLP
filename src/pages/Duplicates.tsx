import { useState } from 'react';
import { AlertTriangle, Search, Shield, Link2, Trash2, CheckCircle, GitMerge } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, PriorityBadge, DeptBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import WorkOrderDetail from '../components/WorkOrderDetail';

export default function Duplicates() {
  const { state, updateWorkOrderStatus, dispatch } = useApp();
  const { success, info } = useToast();
  const [threshold, setThreshold] = useState(state.settings.duplicateThreshold);
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const withDuplicates = state.workOrders.filter((wo) =>
    wo.duplicateMatches.some((dm) => dm.similarity >= threshold),
  );

  const filtered = withDuplicates.filter(
    (wo) =>
      !searchText ||
      wo.issue.toLowerCase().includes(searchText.toLowerCase()) ||
      wo.id.toLowerCase().includes(searchText.toLowerCase()) ||
      wo.location.toLowerCase().includes(searchText.toLowerCase()),
  );

  const handleMarkDuplicate = (woId: string, matchedWoId: string) => {
    updateWorkOrderStatus(woId, 'rejected', `Marked as duplicate of ${matchedWoId} by Ajay Nehra`, 'Ajay Nehra');
    success('Marked as Duplicate', `Work order ${woId} rejected as a duplicate of ${matchedWoId}.`);
  };

  const handleDismiss = (woId: string) => {
    dispatch({
      type: 'UPDATE_WORK_ORDER',
      payload: { id: woId, duplicateMatches: [] },
    });
    info('Warning Dismissed', 'Duplicate warning cleared for this work order.');
  };

  const handleKeepBoth = (woId: string) => {
    const wo = state.workOrders.find((w) => w.id === woId);
    if (!wo) return;
    dispatch({
      type: 'UPDATE_WORK_ORDER',
      payload: {
        id: woId,
        duplicateMatches: wo.duplicateMatches.map((dm) => ({ ...dm, resolution: 'kept_both' as const })),
        statusHistory: [
          ...wo.statusHistory,
          { status: wo.status, changedAt: new Date().toISOString(), changedBy: 'Ajay Nehra', note: 'Staff chose to keep both work orders separately' },
        ],
      },
    });
    success('Kept Both', 'Marked to keep both work orders active independently.');
  };

  const handleLinkReports = (woId: string, targetWoId: string) => {
    const wo = state.workOrders.find((w) => w.id === woId);
    const target = state.workOrders.find((w) => w.id === targetWoId);
    if (!wo || !target) return;
    const mergedLinked = [...new Set([...(target.linkedReportIds ?? []), wo.reportId])];
    dispatch({
      type: 'UPDATE_WORK_ORDER',
      payload: {
        id: target.id,
        linkedReportIds: mergedLinked,
        statusHistory: [
          ...target.statusHistory,
          { status: target.status, changedAt: new Date().toISOString(), changedBy: 'Ajay Nehra', note: `Linked report ${wo.reportId} (from ${wo.id})` },
        ],
      },
    });
    dispatch({
      type: 'UPDATE_WORK_ORDER',
      payload: {
        id: wo.id,
        duplicateMatches: wo.duplicateMatches.map((dm) =>
          dm.workOrderId === targetWoId ? { ...dm, resolution: 'linked' as const } : dm,
        ),
      },
    });
    success('Reports Linked', `Linked report ${wo.reportId} to work order ${target.id}.`);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Duplicate Detection</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Jaccard token similarity comparison across issue, location, department, and category. No automatic deletion occurs.
        </p>
      </div>

      {/* Controls */}
      <div className="surface-card p-3.5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search duplicates by ID, issue, or location..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="input pl-9"
          />
        </div>
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">Similarity Threshold:</label>
          <input
            type="range"
            min={30}
            max={100}
            step={5}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-28 accent-[#183D35] dark:accent-[#78A891]"
          />
          <span className="text-xs font-bold text-[var(--accent-primary)] w-10">{threshold}%</span>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="surface-card grid grid-cols-3 divide-x divide-[var(--border-subtle)] text-center">
        <div className="p-4">
          <p className="font-display text-2xl font-bold text-[#D58B58]">{withDuplicates.length}</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Matches Found</p>
        </div>
        <div className="p-4">
          <p className="font-display text-2xl font-bold text-[var(--accent-primary)]">{threshold}%</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Active Threshold</p>
        </div>
        <div className="p-4">
          <p className="font-display text-2xl font-bold text-[var(--text-primary)]">{state.workOrders.length}</p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Total Work Orders</p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card p-16 text-center">
          <Shield className="w-10 h-10 text-[#3C8967] mx-auto mb-3" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No duplicate warnings at {threshold}% threshold</p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">Lower the threshold slider to inspect weaker matches</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((wo) => {
            const matches = wo.duplicateMatches.filter((dm) => dm.similarity >= threshold);
            const firstMatch = matches[0];
            const isKeptBoth = matches.some((m) => m.resolution === 'kept_both');
            const isLinked = matches.some((m) => m.resolution === 'linked');

            return (
              <div key={wo.id} className="surface-card p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <AlertTriangle className="w-4 h-4 text-[#D58B58]" />
                      <span className="font-display font-semibold text-[var(--text-primary)]">{wo.issue}</span>
                      {isKeptBoth && <span className="badge bg-[var(--bg-sage-tint)] text-[var(--accent-primary)] border border-[var(--border-subtle)]">Kept Both</span>}
                      {isLinked && <span className="badge bg-[var(--bg-sage-tint)] text-[var(--accent-primary)] border border-[var(--border-subtle)]">Reports Linked</span>}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-[var(--text-secondary)]">{wo.id}</span>
                      <PriorityBadge priority={wo.priority} />
                      <StatusBadge status={wo.status} />
                      <DeptBadge dept={wo.department} />
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {wo.location || 'Location unspecified'} · Reported by {wo.submittedByName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => setSelectedId(wo.id)} className="btn-secondary text-xs">View</button>
                    {firstMatch && (
                      <button onClick={() => handleLinkReports(wo.id, firstMatch.workOrderId)} className="btn-secondary text-xs">
                        <GitMerge className="w-3.5 h-3.5" /> Link Reports
                      </button>
                    )}
                    <button onClick={() => handleKeepBoth(wo.id)} className="btn-secondary text-xs">Keep Both</button>
                    <button onClick={() => handleDismiss(wo.id)} className="btn-secondary text-xs text-[#3C8967]">
                      <CheckCircle className="w-3.5 h-3.5" /> Dismiss
                    </button>
                    {wo.status !== 'rejected' && firstMatch && (
                      <button onClick={() => handleMarkDuplicate(wo.id, firstMatch.workOrderId)} className="btn-danger text-xs">
                        <Trash2 className="w-3.5 h-3.5" /> Mark Duplicate
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {matches.map((dm) => {
                    const matchWo = state.workOrders.find((w) => w.id === dm.workOrderId);
                    if (!matchWo) return null;
                    return (
                      <div key={dm.workOrderId} className="flex items-center gap-4 p-3.5 rounded-lg bg-[#D58B58]/10 border border-[#D58B58]/30">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link2 className="w-3.5 h-3.5 text-[#D58B58] flex-shrink-0" />
                            <span className="font-medium text-sm text-[var(--text-primary)]">{matchWo.issue}</span>
                            <span className="font-mono text-xs text-[var(--text-secondary)]">{matchWo.id}</span>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                            {matchWo.location || 'Location unspecified'} · {matchWo.department} · Matched on: {dm.matchedOn.join(', ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-center">
                            <p className="font-display text-lg font-bold text-[#A96030] dark:text-[#E8B98D]">{dm.similarity}%</p>
                            <p className="text-[10px] text-[var(--text-secondary)]">similarity</p>
                          </div>
                          <button onClick={() => setSelectedId(matchWo.id)} className="btn-secondary text-xs">View</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedId && (
        <Modal isOpen={true} onClose={() => setSelectedId(null)} title={`Work Order — ${selectedId}`} size="2xl">
          <WorkOrderDetail workOrderId={selectedId} onClose={() => setSelectedId(null)} />
        </Modal>
      )}
    </div>
  );
}
