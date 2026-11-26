import { useState, type ChangeEvent } from 'react';
import {
  Wrench, CheckCircle2, Play, Pause, AlertTriangle, Clock,
  PackagePlus, Upload, MessageSquarePlus, Search
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, PriorityBadge, DeptBadge, RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { isWorkOrderOverdue } from '../store/storage';
import type { WorkOrder } from '../types';

type WorkerTab = 'all' | 'assigned' | 'accepted' | 'in_progress' | 'on_hold' | 'urgent' | 'completed';

export default function WorkerDashboard({ tasksOnly = false }: { tasksOnly?: boolean }) {
  const {
    state, dispatch, updateWorkOrderStatus, addProgressNote, addResourceRequest, addCompletionEvidence
  } = useApp();
  const { currentUser } = useAuth();
  const { success, error: showError, info } = useToast();

  const [tab, setTab] = useState<WorkerTab>('all');
  const [search, setSearch] = useState('');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [progressText, setProgressText] = useState('');
  const [holdReason, setHoldReason] = useState('');
  const [completionNote, setCompletionNote] = useState('');
  const [resItem, setResItem] = useState('');
  const [resQty, setResQty] = useState('1');
  const [resNote, setResNote] = useState('');
  const [evidenceCaption, setEvidenceCaption] = useState('');

  if (!currentUser) return null;

  const myTasks = state.workOrders
    .filter((wo) => wo.assignedWorkerId === currentUser.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const newAssigned = myTasks.filter((w) => w.status === 'assigned');
  const acceptedTasks = myTasks.filter((w) => w.status === 'accepted' || w.status === 'pending_verification' || w.status === 'verified');
  const inProgress = myTasks.filter((w) => w.status === 'in_progress');
  const onHold = myTasks.filter((w) => w.status === 'on_hold');
  const completed = myTasks.filter((w) => w.status === 'completed');
  const urgent = myTasks.filter(
    (w) => (w.priority === 'critical' || w.priority === 'high') && w.status !== 'completed' && w.status !== 'rejected',
  );
  const completionRate = myTasks.length > 0 ? Math.round((completed.length / myTasks.length) * 100) : 0;

  const filteredTasks = myTasks
    .filter((wo) => {
      if (tab === 'assigned') return wo.status === 'assigned';
      if (tab === 'accepted') return wo.status === 'accepted';
      if (tab === 'in_progress') return wo.status === 'in_progress';
      if (tab === 'on_hold') return wo.status === 'on_hold';
      if (tab === 'completed') return wo.status === 'completed';
      if (tab === 'urgent') return (wo.priority === 'critical' || wo.priority === 'high') && wo.status !== 'completed' && wo.status !== 'rejected';
      return true;
    })
    .filter(
      (wo) =>
        !search ||
        wo.id.toLowerCase().includes(search.toLowerCase()) ||
        wo.issue.toLowerCase().includes(search.toLowerCase()) ||
        wo.location.toLowerCase().includes(search.toLowerCase()) ||
        wo.submittedByName.toLowerCase().includes(search.toLowerCase()),
    );

  const activeTask: WorkOrder | undefined = myTasks.find((t) => t.id === activeTaskId);
  const activeReport = activeTask ? state.reports.find((r) => r.id === activeTask.reportId) : undefined;

  const handleAccept = (wo: WorkOrder) => {
    updateWorkOrderStatus(wo.id, 'accepted', `Accepted by ${currentUser.name}`, currentUser.name);
    success('Task Accepted', `${wo.id} marked as Accepted.`);
  };

  const handleStart = (wo: WorkOrder) => {
    updateWorkOrderStatus(wo.id, 'in_progress', `Work started by ${currentUser.name}`, currentUser.name);
    success('Work Started', `${wo.id} is now In Progress. Reporter and Ajay Nehra notified.`);
  };

  const handlePutOnHold = (wo: WorkOrder) => {
    if (!holdReason.trim()) {
      showError('Reason Required', 'Please specify why work is being put on hold.');
      return;
    }
    updateWorkOrderStatus(wo.id, 'on_hold', holdReason.trim(), currentUser.name);
    setHoldReason('');
    info('Put On Hold', `${wo.id} moved to On Hold.`);
  };

  const handleComplete = (wo: WorkOrder) => {
    updateWorkOrderStatus(
      wo.id,
      'completed',
      completionNote.trim() || `Completed by ${currentUser.name}`,
      currentUser.name,
    );
    setCompletionNote('');
    success('Work Completed', `${wo.id} marked Completed. Complainant and Admin notified.`);
  };

  const handleAddProgressNote = (wo: WorkOrder) => {
    if (!progressText.trim()) return;
    addProgressNote(wo.id, progressText, currentUser.name, currentUser.role);
    setProgressText('');
    success('Progress Note Added', 'Visible to complainant and admin.');
  };

  const handleResourceRequest = (wo: WorkOrder) => {
    if (!resItem.trim()) {
      showError('Missing Item', 'Enter the required material or spare part.');
      return;
    }
    addResourceRequest(wo.id, resItem, resQty, resNote, currentUser.name);
    setResItem('');
    setResQty('1');
    setResNote('');
    success('Resource Request Sent', 'Admin has been notified of the resource request.');
  };

  const handleEvidenceUpload = (wo: WorkOrder, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' && file.size < 400000 ? reader.result : undefined;
      addCompletionEvidence(wo.id, file.name, dataUrl, evidenceCaption, currentUser.name);
      setEvidenceCaption('');
      success('Evidence Uploaded', `Attached ${file.name} to ${wo.id}.`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {tasksOnly ? 'Assigned Maintenance Tasks' : `${currentUser.name} · Technician Queue`}
            </h1>
            {currentUser.department && <DeptBadge dept={currentUser.department} />}
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {currentUser.designation ?? 'Department Technician'} · Status changes synchronize automatically with Admin and complainants.
          </p>
        </div>

        <button
          onClick={() => dispatch({ type: 'TOGGLE_WORKER_AVAILABILITY', payload: currentUser.id })}
          className="btn-secondary text-xs"
        >
          <span className={`w-2 h-2 rounded-full ${currentUser.available !== false ? 'bg-[#3C8967]' : 'bg-[#C65C55]'}`} />
          {currentUser.available !== false ? 'Available for Routing' : 'Unavailable'}
        </button>
      </div>

      <div className={`grid grid-cols-1 ${tasksOnly ? '' : 'lg:grid-cols-12'} gap-5 items-start`}>
        {/* Main Task List */}
        <div className={`${tasksOnly ? '' : 'lg:col-span-8'} space-y-4`}>
          {/* Filter Tabs + Search */}
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex flex-wrap gap-1.5">
              {([
                { k: 'all', l: `All (${myTasks.length})` },
                { k: 'assigned', l: `New (${newAssigned.length})` },
                { k: 'accepted', l: `Accepted (${acceptedTasks.length})` },
                { k: 'in_progress', l: `In Progress (${inProgress.length})` },
                { k: 'on_hold', l: `On Hold (${onHold.length})` },
                { k: 'urgent', l: `Urgent (${urgent.length})` },
                { k: 'completed', l: `Completed (${completed.length})` },
              ] as { k: WorkerTab; l: string }[]).map((item) => (
                <button
                  key={item.k}
                  onClick={() => setTab(item.k)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    tab === item.k
                      ? 'bg-[var(--accent-primary)] text-white dark:text-[#131917]'
                      : 'bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.l}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks or reporter..."
                className="input pl-8 text-xs"
              />
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="surface-card p-12 text-center">
              <Wrench className="w-10 h-10 text-[var(--text-muted)] mx-auto mb-3" />
              <p className="font-medium text-sm text-[var(--text-primary)]">No tasks in this queue</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map((wo) => {
                const overdue = isWorkOrderOverdue(wo);
                return (
                  <div
                    key={wo.id}
                    className={`surface-card p-4 space-y-3 ${overdue ? 'border-[#C65C55]/50' : ''}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">{wo.id}</span>
                          <PriorityBadge priority={wo.priority} />
                          <StatusBadge status={wo.status} />
                          {overdue && (
                            <span className="badge bg-[#C65C55]/12 text-[#A7443E] dark:text-[#E88C86] border border-[#C65C55]/30">
                              <AlertTriangle className="w-3 h-3" /> Overdue
                            </span>
                          )}
                        </div>
                        <h3 className="font-display font-semibold text-sm text-[var(--text-primary)]">{wo.issue}</h3>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {wo.status === 'assigned' && (
                          <button onClick={() => handleAccept(wo)} className="btn-primary text-xs py-1.5 px-3">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                          </button>
                        )}
                        {(wo.status === 'assigned' || wo.status === 'accepted' || wo.status === 'on_hold') && (
                          <button onClick={() => handleStart(wo)} className="btn-secondary text-xs py-1.5 px-3">
                            <Play className="w-3.5 h-3.5" /> Start
                          </button>
                        )}
                        <button onClick={() => setActiveTaskId(wo.id)} className="btn-secondary text-xs py-1.5 px-3">
                          Workspace →
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span>Location: <strong className="text-[var(--text-primary)]">{wo.location || 'Unspecified'}</strong></span>
                      <span>Duration: <strong className="text-[var(--text-primary)]">{wo.duration || 'Unspecified'}</strong></span>
                      <span className="inline-flex items-center gap-1.5">
                        Reporter: <strong className="text-[var(--text-primary)]">{wo.submittedByName}</strong>
                        <RoleBadge role={wo.submittedByRole} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Rail: Completion Stats & Summary */}
        {!tasksOnly && (
          <div className="lg:col-span-4 space-y-4">
            <div className="surface-card p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Completion Statistics</h3>
              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-xs text-[var(--text-secondary)]">Department Resolution Rate</span>
                  <span className="font-display text-xl font-bold text-[#3C8967] dark:text-[#62B18C]">{completionRate}%</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div className="h-full rounded-full bg-[#3C8967]" style={{ width: `${completionRate}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <div className="surface-subtle p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">New Assigned</p>
                  <p className="font-display text-lg font-bold text-[var(--text-primary)]">{newAssigned.length}</p>
                </div>
                <div className="surface-subtle p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">In Progress</p>
                  <p className="font-display text-lg font-bold text-[var(--accent-primary)]">{inProgress.length}</p>
                </div>
                <div className="surface-subtle p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">Urgent Active</p>
                  <p className="font-display text-lg font-bold text-[#C65C55]">{urgent.length}</p>
                </div>
                <div className="surface-subtle p-3">
                  <p className="text-[11px] text-[var(--text-secondary)]">Completed</p>
                  <p className="font-display text-lg font-bold text-[#3C8967] dark:text-[#62B18C]">{completed.length}</p>
                </div>
              </div>
            </div>

            <div className="surface-card p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Recent Task Updates</h3>
              {myTasks.slice(0, 4).map((t) => {
                const last = t.statusHistory[t.statusHistory.length - 1];
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTaskId(t.id)}
                    className="w-full text-left pb-2.5 border-b last:border-b-0 border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] -mx-2 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[var(--accent-primary)]">{t.id}</span>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate mt-0.5">{t.issue}</p>
                    {last?.note && <p className="text-[11px] text-[var(--text-secondary)] truncate">{last.note}</p>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Task Workspace Modal */}
      {activeTask && (
        <Modal
          isOpen={true}
          onClose={() => setActiveTaskId(null)}
          title={`Task Workspace — ${activeTask.id}`}
          size="2xl"
        >
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={activeTask.priority} />
              <StatusBadge status={activeTask.status} />
              <DeptBadge dept={activeTask.department} />
              {isWorkOrderOverdue(activeTask) && (
                <span className="badge bg-[#C65C55]/12 text-[#A7443E] border border-[#C65C55]/30">Overdue</span>
              )}
            </div>

            <div className="surface-subtle p-3.5 space-y-1.5 text-xs">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{activeTask.issue}</p>
              <p className="text-[var(--text-secondary)]">
                Location: <strong className="text-[var(--text-primary)]">{activeTask.location || 'Unspecified'}</strong> · Duration:{' '}
                <strong className="text-[var(--text-primary)]">{activeTask.duration || 'Unspecified'}</strong>
              </p>
              <p className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                Complainant: <strong className="text-[var(--text-primary)]">{activeTask.submittedByName}</strong>
                <RoleBadge role={activeTask.submittedByRole} />
              </p>
              {activeReport && (
                <p className="italic text-[var(--text-secondary)] pt-1">Original Complaint: "{activeReport.originalTranscript}"</p>
              )}
            </div>

            {activeTask.clarificationReplies && activeTask.clarificationReplies.length > 0 && (
              <div className="p-3 rounded-lg bg-[var(--bg-sage-tint)] border border-[var(--border-subtle)] space-y-1">
                <p className="text-xs font-semibold text-[var(--accent-primary)]">Additional Info from Reporter:</p>
                {activeTask.clarificationReplies.map((cr) => (
                  <p key={cr.id} className="text-xs text-[var(--text-primary)]">
                    • {cr.message} <span className="text-[10px] text-[var(--text-muted)]">({new Date(cr.createdAt).toLocaleString()})</span>
                  </p>
                ))}
              </div>
            )}

            {activeTask.status !== 'completed' && activeTask.status !== 'rejected' && (
              <div className="surface-subtle p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--text-primary)]">Status Transitions</p>
                <div className="flex flex-wrap gap-2">
                  {activeTask.status === 'assigned' && (
                    <button onClick={() => handleAccept(activeTask)} className="btn-primary text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accept Work Order
                    </button>
                  )}
                  {activeTask.status !== 'in_progress' && (
                    <button onClick={() => handleStart(activeTask)} className="btn-primary text-xs">
                      <Play className="w-3.5 h-3.5" /> Start Working (In Progress)
                    </button>
                  )}
                </div>

                <div className="flex gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <input
                    value={holdReason}
                    onChange={(e) => setHoldReason(e.target.value)}
                    placeholder="Reason for hold (e.g., waiting for valve spare part)..."
                    className="input text-xs flex-1"
                  />
                  <button onClick={() => handlePutOnHold(activeTask)} className="btn-secondary text-xs whitespace-nowrap">
                    <Pause className="w-3.5 h-3.5" /> Put On Hold
                  </button>
                </div>

                <div className="flex gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <input
                    value={completionNote}
                    onChange={(e) => setCompletionNote(e.target.value)}
                    placeholder="Completion summary note..."
                    className="input text-xs flex-1"
                  />
                  <button onClick={() => handleComplete(activeTask)} className="btn-primary text-xs whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <MessageSquarePlus className="w-3.5 h-3.5" /> Progress Notes
              </p>
              <div className="flex gap-2">
                <input
                  value={progressText}
                  onChange={(e) => setProgressText(e.target.value)}
                  placeholder="Write an update on repair progress..."
                  className="input text-xs flex-1"
                />
                <button onClick={() => handleAddProgressNote(activeTask)} className="btn-secondary text-xs">Add Note</button>
              </div>
              {activeTask.progressNotes?.map((pn) => (
                <div key={pn.id} className="surface-subtle p-2.5 text-xs">
                  <strong>{pn.authorName}:</strong> {pn.note}
                  <span className="text-[10px] text-[var(--text-muted)] ml-2">{new Date(pn.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <PackagePlus className="w-3.5 h-3.5" /> Request Additional Resources
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  value={resItem}
                  onChange={(e) => setResItem(e.target.value)}
                  placeholder="Material / spare part..."
                  className="input text-xs sm:col-span-2"
                />
                <input value={resQty} onChange={(e) => setResQty(e.target.value)} placeholder="Qty" className="input text-xs" />
                <button onClick={() => handleResourceRequest(activeTask)} className="btn-secondary text-xs justify-center">
                  Request
                </button>
              </div>
              <input
                value={resNote}
                onChange={(e) => setResNote(e.target.value)}
                placeholder="Optional justification note..."
                className="input text-xs"
              />
              {activeTask.resourceRequests?.map((rr) => (
                <div key={rr.id} className="flex items-center justify-between surface-subtle p-2 text-xs">
                  <span>{rr.quantity ? `${rr.quantity}× ` : ''}{rr.item} {rr.note ? `(${rr.note})` : ''}</span>
                  <span className={`badge ${rr.status === 'approved' ? 'bg-[#3C8967]/15 text-[#276348]' : 'bg-[#D49A45]/15 text-[#9B6D22]'}`}>
                    {rr.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" /> Completion Evidence / Photos
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={evidenceCaption}
                  onChange={(e) => setEvidenceCaption(e.target.value)}
                  placeholder="Photo caption (e.g., Replaced tap & tested)..."
                  className="input text-xs flex-1"
                />
                <label className="btn-secondary text-xs cursor-pointer justify-center">
                  <Upload className="w-3.5 h-3.5" /> Attach Photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleEvidenceUpload(activeTask, e)} />
                </label>
              </div>
              {activeTask.completionEvidence && activeTask.completionEvidence.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {activeTask.completionEvidence.map((ev) => (
                    <div key={ev.id} className="p-2 rounded-lg border border-[var(--border-subtle)] text-xs">
                      {ev.dataUrl && <img src={ev.dataUrl} alt={ev.fileName} className="w-24 h-20 object-cover rounded mb-1" />}
                      <p className="font-medium truncate max-w-[140px]">{ev.fileName}</p>
                      {ev.caption && <p className="text-[11px] text-[var(--text-muted)]">{ev.caption}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Status History
              </p>
              <div className="space-y-1.5">
                {activeTask.statusHistory.map((h, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs flex-wrap">
                    <StatusBadge status={h.status} />
                    <span className="text-[var(--text-muted)]">{new Date(h.changedAt).toLocaleString()}</span>
                    {h.changedBy && <span className="text-[var(--text-secondary)]">by {h.changedBy}</span>}
                    {h.note && <span className="text-[var(--text-secondary)] italic">— {h.note}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
