import { useState } from 'react';
import { CheckSquare, Search, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, PriorityBadge, ConfidenceBadge, DeptBadge, RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import WorkOrderDetail from '../components/WorkOrderDetail';

export default function Verification() {
  const { state, updateWorkOrderStatus } = useApp();
  const { success } = useToast();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low_confidence' | 'flagged' | 'pending'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const needsReview = state.workOrders
    .filter((wo) => {
      if (filter === 'low_confidence') return wo.confidence < state.settings.confidenceThreshold;
      if (filter === 'flagged') return wo.flaggedForReview;
      if (filter === 'pending') return wo.status === 'pending_verification';
      return wo.status === 'pending_verification' || wo.flaggedForReview || wo.confidence < state.settings.confidenceThreshold;
    })
    .filter(
      (wo) =>
        !search ||
        wo.issue.toLowerCase().includes(search.toLowerCase()) ||
        wo.id.toLowerCase().includes(search.toLowerCase()) ||
        wo.submittedByName.toLowerCase().includes(search.toLowerCase()) ||
        wo.location.toLowerCase().includes(search.toLowerCase()),
    );

  const handleApprove = (id: string) => {
    updateWorkOrderStatus(id, 'verified', 'Approved by Ajay Nehra', 'Ajay Nehra');
    success('Work Order Verified', 'Status updated to Verified.');
  };

  const handleReject = (id: string) => {
    updateWorkOrderStatus(id, 'rejected', 'Rejected by Ajay Nehra', 'Ajay Nehra');
    success('Work Order Rejected', 'Status updated to Rejected.');
  };

  const counts = {
    all: state.workOrders.filter(
      (wo) => wo.status === 'pending_verification' || wo.flaggedForReview || wo.confidence < state.settings.confidenceThreshold,
    ).length,
    pending: state.workOrders.filter((wo) => wo.status === 'pending_verification').length,
    flagged: state.workOrders.filter((wo) => wo.flaggedForReview).length,
    low_confidence: state.workOrders.filter((wo) => wo.confidence < state.settings.confidenceThreshold).length,
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Verification & Review</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Verify NLP extractions, edit location/department/priority, flag missing details, or approve/reject work orders.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          { key: 'all', label: 'All Needing Review', count: counts.all },
          { key: 'pending', label: 'Pending Verification', count: counts.pending },
          { key: 'flagged', label: 'Flagged', count: counts.flagged },
          { key: 'low_confidence', label: 'Low Confidence', count: counts.low_confidence },
        ] as const).map(({ key, label, count }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              filter === key
                ? 'bg-[var(--accent-primary)] text-white dark:text-[#131917]'
                : 'bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {label}
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                filter === key ? 'bg-white/20 text-white dark:text-[#131917]' : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
        <input type="text" placeholder="Search by ID, issue, reporter, or location..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" />
      </div>

      {needsReview.length === 0 ? (
        <div className="surface-card p-16 text-center">
          <CheckSquare className="w-10 h-10 text-[#3C8967] mx-auto mb-3" />
          <p className="text-sm font-medium text-[var(--text-primary)]">All caught up! No items match this filter.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {needsReview.map((wo) => {
            const report = state.reports.find((r) => r.id === wo.reportId);
            return (
              <div key={wo.id} className="surface-card p-5">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">{wo.id}</span>
                      <PriorityBadge priority={wo.priority} />
                      <StatusBadge status={wo.status} />
                      <ConfidenceBadge confidence={wo.confidence} threshold={state.settings.confidenceThreshold} />
                      <RoleBadge role={wo.submittedByRole} />
                      <span className="text-xs text-[var(--text-secondary)]">{wo.submittedByName}</span>
                    </div>

                    <h3 className="font-display font-semibold text-[var(--text-primary)]">{wo.issue}</h3>
                    <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-[var(--text-secondary)]">
                      <DeptBadge dept={wo.department} />
                      {wo.location ? (
                        <span>Location: <strong className="text-[var(--text-primary)]">{wo.location}</strong></span>
                      ) : (
                        <span className="text-[#C65C55] font-medium">Location missing</span>
                      )}
                      <span>Duration: {wo.duration || 'Unspecified'}</span>
                    </div>

                    {wo.flagReason && (
                      <p className="text-xs text-[#9B6D22] dark:text-[#E5B869] mt-2">{wo.flagReason}</p>
                    )}

                    {report && (
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="surface-subtle p-2.5">
                          <p className="text-[11px] font-medium text-[var(--text-secondary)] mb-0.5">Original Transcript</p>
                          <p className="text-xs text-[var(--text-primary)] italic">"{report.originalTranscript}"</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[var(--bg-sage-tint)] border border-[var(--border-subtle)]">
                          <p className="text-[11px] font-medium text-[var(--accent-primary)] mb-0.5">Normalized Transcript</p>
                          <p className="text-xs text-[var(--text-primary)]">{report.normalizedTranscript}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 sm:items-end flex-shrink-0">
                    <button onClick={() => setSelectedId(wo.id)} className="btn-secondary text-xs w-full sm:w-auto justify-center">
                      Review & Edit <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    {wo.status === 'pending_verification' && (
                      <>
                        <button onClick={() => handleApprove(wo.id)} className="btn-primary text-xs w-full sm:w-auto justify-center">
                          Approve
                        </button>
                        <button onClick={() => handleReject(wo.id)} className="btn-danger text-xs w-full sm:w-auto justify-center">
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedId && (
        <Modal isOpen={true} onClose={() => setSelectedId(null)} title={`Review Work Order — ${selectedId}`} size="2xl">
          <WorkOrderDetail workOrderId={selectedId} onClose={() => setSelectedId(null)} />
        </Modal>
      )}
    </div>
  );
}
