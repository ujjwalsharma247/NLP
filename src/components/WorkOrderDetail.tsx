import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, PriorityBadge, ConfidenceBadge, DeptBadge, RoleBadge } from './ui/Badge';
import type { WorkOrder, WorkOrderStatus } from '../types';
import { STATUS_LABELS, PRIORITY_LABELS, CATEGORY_LABELS } from '../types';

interface Props {
  workOrderId: string;
  onClose?: () => void;
}

const STATUS_OPTIONS: WorkOrderStatus[] = [
  'pending_verification', 'verified', 'assigned', 'accepted', 'in_progress', 'on_hold', 'completed', 'rejected',
];

type EditableKey = 'issue' | 'description' | 'location' | 'department' | 'category' | 'priority' | 'duration';

export default function WorkOrderDetail({ workOrderId, onClose }: Props) {
  const { state, updateWorkOrderStatus, assignWorker, addCorrection, dispatch } = useApp();
  const { currentUser } = useAuth();
  const { success, warning } = useToast();
  const wo = state.workOrders.find((w) => w.id === workOrderId);

  const [newStatus, setNewStatus] = useState<WorkOrderStatus>(wo?.status ?? 'pending_verification');
  const [statusNote, setStatusNote] = useState('');
  const [selectedWorkerId, setSelectedWorkerId] = useState(wo?.assignedWorkerId ?? '');
  const [editField, setEditField] = useState<EditableKey | ''>('');
  const [editValue, setEditValue] = useState('');
  const [clarificationText, setClarificationText] = useState('');
  const [showFlagForm, setShowFlagForm] = useState(false);
  const [flagText, setFlagText] = useState('');

  if (!wo) return <p className="text-[var(--text-secondary)] text-sm">Work order not found.</p>;

  const report = state.reports.find((r) => r.id === wo.reportId);
  const workers = state.users.filter((u) => u.role === 'worker');

  const getFieldValue = (order: WorkOrder, key: EditableKey): string => {
    const val = order[key];
    return val == null ? '' : String(val);
  };

  const handleStatusChange = () => {
    updateWorkOrderStatus(wo.id, newStatus, statusNote || undefined, currentUser?.name ?? 'Ajay Nehra');
    success('Status Updated', `Work order status changed to ${STATUS_LABELS[newStatus]}`);
    setStatusNote('');
  };

  const handleAssignWorker = () => {
    if (!selectedWorkerId) {
      warning('Select Worker', 'Choose a maintenance worker to assign.');
      return;
    }
    assignWorker(wo.id, selectedWorkerId, currentUser?.name ?? 'Ajay Nehra');
    setNewStatus('assigned');
    success('Worker Assigned', 'Task routed and worker notified.');
  };

  const handleCorrection = () => {
    if (!editField) return;
    const prev = getFieldValue(wo, editField);
    if (editValue.trim() === prev.trim()) {
      setEditField('');
      return;
    }
    if ((editField === 'issue' || editField === 'description') && !editValue.trim()) {
      warning('Validation Error', `${editField} cannot be empty.`);
      return;
    }
    addCorrection(wo.id, {
      field: editField,
      previousValue: prev || '(empty)',
      newValue: editValue.trim(),
      changedBy: currentUser?.name ?? 'Ajay Nehra',
    });
    if (editField === 'location' && editValue.trim() && wo.flaggedForReview) {
      dispatch({
        type: 'UPDATE_WORK_ORDER',
        payload: { id: wo.id, flaggedForReview: false, flagReason: undefined },
      });
    }
    success('Correction Saved', `${editField} updated and logged in correction history.`);
    setEditField('');
    setEditValue('');
  };

  const handleFlagMissingInfo = () => {
    if (!flagText.trim()) {
      warning('Missing Reason', 'Please enter why information is flagged.');
      return;
    }
    dispatch({
      type: 'UPDATE_WORK_ORDER',
      payload: { id: wo.id, flaggedForReview: true, flagReason: flagText.trim() },
    });
    success('Flagged', 'Work order flagged for missing/unclear information.');
    setFlagText('');
    setShowFlagForm(false);
  };

  const handleRequestClarification = () => {
    if (!clarificationText.trim()) {
      warning('Missing Message', 'Please specify what clarification is needed.');
      return;
    }
    const entry = {
      status: 'on_hold' as WorkOrderStatus,
      changedAt: new Date().toISOString(),
      changedBy: currentUser?.name ?? 'Ajay Nehra',
      note: `Clarification requested: ${clarificationText.trim()}`,
    };
    dispatch({
      type: 'UPDATE_WORK_ORDER',
      payload: {
        id: wo.id,
        status: 'on_hold',
        clarificationRequested: true,
        clarificationNote: clarificationText.trim(),
        flaggedForReview: true,
        flagReason: `Clarification requested: ${clarificationText.trim()}`,
        statusHistory: [...wo.statusHistory, entry],
      },
    });
    setNewStatus('on_hold');
    success('Clarification Requested', 'Status moved to On Hold and complainant notified.');
    setClarificationText('');
  };

  return (
    <div className="space-y-5 text-sm">
      {/* Header badges */}
      <div className="flex flex-wrap items-center gap-2">
        <PriorityBadge priority={wo.priority} />
        <StatusBadge status={wo.status} />
        <DeptBadge dept={wo.department} />
        <ConfidenceBadge confidence={wo.confidence} threshold={state.settings.confidenceThreshold} />
        <RoleBadge role={wo.submittedByRole} />
        {!wo.assignedWorkerId && wo.status !== 'completed' && wo.status !== 'rejected' && (
          <span className="badge bg-[#D49A45]/14 text-[#9B6D22] dark:text-[#E5B869] border border-[#D49A45]/30">
            Unassigned
          </span>
        )}
        {wo.flaggedForReview && (
          <span className="badge bg-[#D49A45]/14 text-[#9B6D22] dark:text-[#E5B869] border border-[#D49A45]/30">
            Flagged
          </span>
        )}
        {wo.duplicateMatches.length > 0 && (
          <span className="badge bg-[#D58B58]/14 text-[#A96030] dark:text-[#E8B98D] border border-[#D58B58]/30">
            Possible Duplicate
          </span>
        )}
      </div>

      {wo.flaggedForReview && wo.flagReason && (
        <div className="p-3 bg-[#D49A45]/10 border border-[#D49A45]/30 rounded-lg text-[var(--text-primary)] text-xs">
          <strong>Review Required:</strong> {wo.flagReason}
        </div>
      )}

      {report && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 surface-subtle p-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--text-secondary)] mb-1">
              Original Transcript ({wo.submittedByName})
            </p>
            <p className="text-xs text-[var(--text-primary)] italic">"{report.originalTranscript}"</p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[var(--text-secondary)] mb-1">Normalized Transcript</p>
            <p className="text-xs text-[var(--text-primary)]">{report.normalizedTranscript}</p>
          </div>
        </div>
      )}

      {/* Core details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {([
          { label: 'Issue', key: 'issue', value: wo.issue },
          { label: 'Location', key: 'location', value: wo.location || 'Not specified' },
          { label: 'Department', key: 'department', value: wo.department },
          { label: 'Category', key: 'category', value: CATEGORY_LABELS[wo.category] ?? wo.category },
          { label: 'Priority', key: 'priority', value: PRIORITY_LABELS[wo.priority] },
          { label: 'Duration', key: 'duration', value: wo.duration || 'Duration unspecified' },
        ] as { label: string; key: EditableKey; value: string }[]).map(({ label, key, value }) => (
          <div key={key}>
            <p className="text-[11px] text-[var(--text-secondary)] mb-0.5">{label}</p>
            <div className="flex items-center gap-2">
              <p className="font-medium text-[var(--text-primary)]">{value}</p>
              <button
                onClick={() => { setEditField(key); setEditValue(getFieldValue(wo, key)); }}
                className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>
          </div>
        ))}
        <div>
          <p className="text-[11px] text-[var(--text-secondary)] mb-0.5">Assigned Technician</p>
          <p className="font-medium text-[var(--text-primary)]">{wo.assignedTo || 'Unassigned'}</p>
        </div>
        <div>
          <p className="text-[11px] text-[var(--text-secondary)] mb-0.5">Heuristic Confidence</p>
          <p className="font-medium text-[var(--text-primary)]">{wo.confidence}% (rule-based)</p>
        </div>
      </div>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-[11px] text-[var(--text-secondary)]">Description</p>
          <button
            onClick={() => { setEditField('description'); setEditValue(wo.description); }}
            className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            Edit
          </button>
        </div>
        <p className="text-[var(--text-primary)] surface-subtle p-3 text-xs leading-relaxed">{wo.description}</p>
      </div>

      {wo.priorityReason && (
        <div>
          <p className="text-[11px] text-[var(--text-secondary)] mb-0.5">Priority Suggestion Reason</p>
          <p className="text-xs text-[var(--text-secondary)] italic">{wo.priorityReason}</p>
        </div>
      )}

      {/* Edit field panel */}
      {editField && (
        <div className="p-4 rounded-xl bg-[var(--bg-sage-tint)] border border-[var(--border-strong)]">
          <p className="text-xs font-semibold text-[var(--accent-primary)] mb-2 capitalize">Editing: {editField}</p>
          {editField === 'department' ? (
            <select value={editValue} onChange={(e) => setEditValue(e.target.value)} className="select mb-2">
              {state.settings.departments.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          ) : editField === 'category' ? (
            <select value={editValue} onChange={(e) => setEditValue(e.target.value)} className="select mb-2">
              {state.settings.categories.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c] ?? c}</option>)}
            </select>
          ) : editField === 'priority' ? (
            <select value={editValue} onChange={(e) => setEditValue(e.target.value)} className="select mb-2">
              {Object.entries(PRIORITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          ) : editField === 'description' ? (
            <textarea value={editValue} onChange={(e) => setEditValue(e.target.value)} rows={3} className="input mb-2" />
          ) : (
            <input
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              placeholder={editField === 'location' ? 'e.g., Hostel B Room 204' : ''}
              className="input mb-2"
            />
          )}
          <div className="flex gap-2">
            <button onClick={handleCorrection} className="btn-primary text-xs">Save Correction</button>
            <button onClick={() => setEditField('')} className="btn-secondary text-xs">Cancel</button>
          </div>
        </div>
      )}

      {/* Admin Worker Assignment & Status Controls */}
      <div className="surface-subtle p-4 space-y-4">
        <div>
          <p className="text-xs font-semibold text-[var(--text-primary)] mb-2">Assign / Reassign Technician</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={selectedWorkerId}
              onChange={(e) => setSelectedWorkerId(e.target.value)}
              className="select flex-1"
            >
              <option value="">— Select Technician —</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.department}){w.available === false ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
            <button onClick={handleAssignWorker} className="btn-primary text-xs whitespace-nowrap">
              Assign Worker
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <p className="text-xs font-semibold text-[var(--text-primary)]">Status & Verification Actions</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as WorkOrderStatus)}
              className="select flex-1"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
            <button onClick={handleStatusChange} className="btn-primary text-xs whitespace-nowrap">Update Status</button>
          </div>
          <input
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            placeholder="Optional status note..."
            className="input text-xs"
          />
        </div>

        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
          <button onClick={() => setShowFlagForm(!showFlagForm)} className="btn-secondary text-xs">
            Flag Missing Info
          </button>
          {wo.status === 'completed' && !wo.adminReviewed && (
            <button
              onClick={() => {
                dispatch({
                  type: 'UPDATE_WORK_ORDER',
                  payload: { id: wo.id, adminReviewed: true, adminReviewNote: 'Reviewed & closed by Ajay Nehra' },
                });
                success('Work Reviewed', 'Marked as reviewed by Admin.');
              }}
              className="btn-primary text-xs"
            >
              Mark Admin Reviewed
            </button>
          )}
        </div>

        {showFlagForm && (
          <div className="space-y-2 pt-2">
            <input
              value={flagText}
              onChange={(e) => setFlagText(e.target.value)}
              placeholder="Describe missing or unclear information..."
              className="input text-xs"
            />
            <div className="flex gap-2">
              <button onClick={handleFlagMissingInfo} className="btn-primary text-xs">Save Flag</button>
              <button onClick={() => setShowFlagForm(false)} className="btn-secondary text-xs">Cancel</button>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Request Clarification from Complainant</p>
          <div className="flex gap-2">
            <input
              value={clarificationText}
              onChange={(e) => setClarificationText(e.target.value)}
              placeholder="Ask student/teacher for room number, floor, or details..."
              className="input text-xs flex-1"
            />
            <button onClick={handleRequestClarification} className="btn-secondary text-xs whitespace-nowrap">
              Send Request
            </button>
          </div>
        </div>
      </div>

      {/* Progress Notes */}
      {wo.progressNotes && wo.progressNotes.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-[var(--text-primary)] mb-2">Technician Progress Notes</p>
          <div className="space-y-1.5">
            {wo.progressNotes.map((pn) => (
              <div key={pn.id} className="surface-subtle p-2.5 text-xs">
                <strong>{pn.authorName}:</strong> {pn.note}{' '}
                <span className="text-[var(--text-muted)]">({new Date(pn.createdAt).toLocaleString()})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {wo.completionEvidence && wo.completionEvidence.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-[#3C8967] dark:text-[#62B18C] mb-2">Completion Evidence</p>
          <div className="flex flex-wrap gap-2">
            {wo.completionEvidence.map((ev) => (
              <div key={ev.id} className="p-2 border border-[var(--border-subtle)] rounded-lg text-xs">
                {ev.dataUrl && <img src={ev.dataUrl} alt={ev.fileName} className="w-24 h-20 object-cover rounded mb-1" />}
                <p className="font-medium">{ev.fileName}</p>
                {ev.caption && <p className="text-[var(--text-muted)]">{ev.caption}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {wo.clarificationReplies && wo.clarificationReplies.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-[var(--accent-primary)] mb-2">Clarification Replies</p>
          <div className="space-y-1.5">
            {wo.clarificationReplies.map((cr) => (
              <div key={cr.id} className="p-2 bg-[var(--bg-sage-tint)] rounded-lg text-xs">
                <strong>{cr.authorName}:</strong> {cr.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {wo.duplicateMatches.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-[#D58B58] mb-2">Potential Duplicates</p>
          {wo.duplicateMatches.map((dm) => {
            const dup = state.workOrders.find((w) => w.id === dm.workOrderId);
            return dup ? (
              <div key={dm.workOrderId} className="p-3 bg-[#D58B58]/10 rounded-lg border border-[#D58B58]/30 mb-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm text-[var(--text-primary)]">{dup.issue}</p>
                  <span className="badge bg-[#D58B58]/15 text-[#A96030] border border-[#D58B58]/30">{dm.similarity}% similar</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Matched on: {dm.matchedOn.join(', ')} · {dup.id}</p>
              </div>
            ) : null;
          })}
        </div>
      )}

      {/* Status History */}
      <div>
        <p className="text-xs font-semibold text-[var(--text-primary)] mb-2">Status History</p>
        <div className="space-y-2">
          {wo.statusHistory.map((entry, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-[#4E8B78] mt-1.5 flex-shrink-0" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={entry.status} />
                  <span className="text-xs text-[var(--text-muted)]">{new Date(entry.changedAt).toLocaleString()}</span>
                  {entry.changedBy && <span className="text-xs text-[var(--text-secondary)]">by {entry.changedBy}</span>}
                </div>
                {entry.note && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{entry.note}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Correction History */}
      {wo.correctionHistory.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-[var(--text-primary)] mb-2">Correction History</p>
          <div className="space-y-2">
            {wo.correctionHistory.map((entry, i) => (
              <div key={i} className="surface-subtle p-2.5 text-xs">
                <p className="font-medium text-[var(--text-primary)] capitalize">{entry.field}</p>
                <p className="text-[var(--text-secondary)]">
                  <span className="line-through">{entry.previousValue}</span> →{' '}
                  <span className="text-[#3C8967] dark:text-[#62B18C] font-medium">{entry.newValue}</span>
                </p>
                <p className="text-[var(--text-muted)]">{new Date(entry.changedAt).toLocaleString()} {entry.changedBy ? `by ${entry.changedBy}` : ''}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {report && (
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <p className="text-xs text-[var(--text-secondary)]">
            Source Report:{' '}
            <Link to={`/reports/${report.id}`} onClick={onClose} className="text-[var(--accent-primary)] hover:underline">
              {report.id}
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
