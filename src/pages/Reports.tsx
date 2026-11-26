import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Search, ChevronRight, FileText, Mic, Upload, Keyboard } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProcessingBadge, StatusBadge, PriorityBadge, RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';

function ReportDetailModal({ reportId, onClose }: { reportId: string; onClose: () => void }) {
  const { state } = useApp();
  const report = state.reports.find((r) => r.id === reportId);
  const workOrders = state.workOrders.filter(
    (wo) => report?.linkedWorkOrderIds.includes(wo.id) || wo.reportId === report?.id,
  );

  if (!report) return null;

  const MethodIcon = report.audioMetadata.method === 'recorded' ? Mic : report.audioMetadata.method === 'uploaded' ? Upload : Keyboard;

  return (
    <Modal isOpen={true} onClose={onClose} title={`Voice Report — ${report.id}`} size="xl">
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-[11px] text-[var(--text-secondary)] mb-1">Submitted By</p>
            <p className="font-medium text-xs text-[var(--text-primary)] mb-1">{report.submittedByName}</p>
            <RoleBadge role={report.submittedByRole} />
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-secondary)] mb-1">Status</p>
            <ProcessingBadge status={report.processingStatus} />
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-secondary)] mb-1">Language</p>
            <span className="font-medium text-xs text-[var(--text-primary)]">{report.language ?? 'Unknown'}</span>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-secondary)] mb-1">Submitted</p>
            <span className="font-medium text-xs text-[var(--text-primary)]">{new Date(report.createdAt).toLocaleString()}</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5">
            <MethodIcon className="w-3.5 h-3.5" />
            Audio Metadata ({report.audioMetadata.method})
          </p>
          <div className="surface-subtle p-3 text-xs space-y-1 text-[var(--text-secondary)]">
            {report.audioMetadata.fileName && <p>File: {report.audioMetadata.fileName}</p>}
            {report.audioMetadata.fileSize && <p>Size: {(report.audioMetadata.fileSize / 1024).toFixed(1)} KB</p>}
            {report.audioMetadata.duration !== undefined && <p>Duration: {report.audioMetadata.duration.toFixed(1)}s</p>}
            {report.audioMetadata.transcriptionEngine && <p>Transcription Source: {report.audioMetadata.transcriptionEngine}</p>}
            {report.audioMetadata.recordedAt && <p>Captured: {new Date(report.audioMetadata.recordedAt).toLocaleString()}</p>}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)] mb-1.5">Original Transcript</p>
          <div className="surface-subtle p-3 text-sm text-[var(--text-primary)] italic">
            "{report.originalTranscript}"
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)] mb-1.5">Normalized Transcript</p>
          <div className="p-3 rounded-lg bg-[var(--bg-sage-tint)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]">
            {report.normalizedTranscript}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">Generated Work Orders ({workOrders.length})</p>
          {workOrders.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No work orders linked.</p>
          ) : (
            <div className="space-y-2">
              {workOrders.map((wo) => (
                <Link
                  key={wo.id}
                  to={`/work-orders/${wo.id}`}
                  onClick={onClose}
                  className="flex items-center gap-3 p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono text-[var(--accent-primary)]">{wo.id}</span>
                      <span className="text-sm font-medium text-[var(--text-primary)]">{wo.issue}</span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {wo.department} · {wo.location || 'Location unspecified'} · {wo.duration || 'Duration unspecified'}
                    </p>
                  </div>
                  <PriorityBadge priority={wo.priority} />
                  <StatusBadge status={wo.status} />
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default function Reports() {
  const { state } = useApp();
  const { id } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [modalId, setModalId] = useState<string | null>(null);
  const selectedId = id ?? modalId;

  const handleCloseModal = () => {
    setModalId(null);
    if (id) navigate('/reports');
  };

  const filtered = state.reports.filter((r) => {
    const matchSearch =
      !search ||
      r.originalTranscript.toLowerCase().includes(search.toLowerCase()) ||
      r.normalizedTranscript.toLowerCase().includes(search.toLowerCase()) ||
      r.submittedByName.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || r.processingStatus === statusFilter;
    const matchMethod = methodFilter === 'all' || r.audioMetadata.method === methodFilter;
    return matchSearch && matchStatus && matchMethod;
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">All Reports</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {state.reports.length} voice & text reports submitted across campus · {filtered.length} shown
          </p>
        </div>
        <Link to="/new-report" className="btn-primary text-xs">
          <Mic className="w-3.5 h-3.5" /> New Report
        </Link>
      </div>

      {/* Filters */}
      <div className="surface-card p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search by ID, reporter name, original or normalized transcript..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select sm:w-44">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="processed">Processed</option>
          <option value="failed">Failed</option>
        </select>
        <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="select sm:w-44">
          <option value="all">All Input Methods</option>
          <option value="recorded">Recorded Audio</option>
          <option value="uploaded">Uploaded File</option>
          <option value="manual">Manual Input</option>
        </select>
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-16 text-center">
            <FileText className="w-10 h-10 text-[var(--text-muted)] mx-auto mb-3" />
            <p className="text-sm font-medium text-[var(--text-primary)]">No reports found</p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">Adjust your search or filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Report ID</th>
                  <th className="text-left px-4 py-3 font-medium">Original & Normalized Transcript</th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Reporter</th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Status</th>
                  <th className="text-center px-4 py-3 font-medium whitespace-nowrap">Orders</th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Date</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((report) => {
                  const linkedCount = state.workOrders.filter(
                    (wo) => report.linkedWorkOrderIds.includes(wo.id) || wo.reportId === report.id,
                  ).length;
                  return (
                    <tr key={report.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs font-medium text-[var(--accent-primary)] whitespace-nowrap">
                        {report.id}
                      </td>
                      <td className="px-4 py-3.5 max-w-sm">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">{report.originalTranscript}</p>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">Normalized: {report.normalizedTranscript}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <RoleBadge role={report.submittedByRole} />
                          <span className="font-medium text-[var(--text-primary)]">{report.submittedByName}</span>
                        </div>
                        <span className="text-[11px] text-[var(--text-muted)] capitalize">
                          {report.audioMetadata.method} · {report.language ?? 'Auto'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap"><ProcessingBadge status={report.processingStatus} /></td>
                      <td className="px-4 py-3.5 text-center font-semibold text-xs text-[var(--accent-primary)]">{linkedCount}</td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button onClick={() => setModalId(report.id)} className="btn-ghost text-xs">
                          View <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedId && <ReportDetailModal reportId={selectedId} onClose={handleCloseModal} />}
    </div>
  );
}
