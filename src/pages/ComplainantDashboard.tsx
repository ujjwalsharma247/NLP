import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic, FileText, Clock, CheckCircle2, MessageSquare, AlertCircle,
  Send, Search, ChevronDown, ChevronUp, Image as ImageIcon, GraduationCap, BookOpen
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge, PriorityBadge, DeptBadge, ProcessingBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import type { WorkOrder, WorkOrderStatus } from '../types';

const PROGRESS_STEPS: { label: string }[] = [
  { label: 'Submitted' },
  { label: 'Assigned' },
  { label: 'Accepted' },
  { label: 'In Progress' },
  { label: 'Completed' },
];

function getStepIndex(status: WorkOrderStatus): number {
  if (status === 'completed') return 4;
  if (status === 'in_progress' || status === 'on_hold') return 3;
  if (status === 'accepted') return 2;
  if (status === 'assigned') return 1;
  return 0;
}

export default function ComplainantDashboard({ listOnly = false }: { listOnly?: boolean }) {
  const { state, addClarificationReply, addFeedback } = useApp();
  const { currentUser } = useAuth();
  const { success, error: showError } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [clarifyInputs, setClarifyInputs] = useState<Record<string, string>>({});
  const [feedbackTarget, setFeedbackTarget] = useState<WorkOrder | null>(null);
  const [fbComment, setFbComment] = useState('');
  const [fbRating, setFbRating] = useState('5 / 5 – Issue resolved satisfactorily');

  if (!currentUser) return null;

  const isTeacher = currentUser.role === 'teacher';

  const myReports = state.reports
    .filter((r) => r.submittedByUserId === currentUser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const myWorkOrders = state.workOrders
    .filter((wo) => wo.submittedByUserId === currentUser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const activeCount = myWorkOrders.filter((w) => w.status !== 'completed' && w.status !== 'rejected').length;
  const completedCount = myWorkOrders.filter((w) => w.status === 'completed').length;
  const clarificationCount = myWorkOrders.filter((w) => w.clarificationRequested).length;

  const filteredReports = myReports.filter((r) => {
    const linkedOrders = myWorkOrders.filter((w) => w.reportId === r.id || r.linkedWorkOrderIds.includes(w.id));
    const matchesSearch =
      !search ||
      r.originalTranscript.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase()) ||
      linkedOrders.some((w) => w.id.toLowerCase().includes(search.toLowerCase()) || w.issue.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || linkedOrders.some((w) => w.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  // Recent activity feed across this user's work orders
  const recentActivity = myWorkOrders
    .flatMap((wo) =>
      wo.statusHistory.map((sh) => ({
        id: `${wo.id}-${sh.changedAt}`,
        woId: wo.id,
        issue: wo.issue,
        status: sh.status,
        note: sh.note,
        changedBy: sh.changedBy,
        changedAt: sh.changedAt,
      })),
    )
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt))
    .slice(0, 6);

  const handleSendClarification = (woId: string) => {
    const msg = (clarifyInputs[woId] ?? '').trim();
    if (!msg) {
      showError('Empty Message', 'Please enter additional information or clarification.');
      return;
    }
    addClarificationReply(woId, msg, currentUser.name, currentUser.role);
    setClarifyInputs((prev) => ({ ...prev, [woId]: '' }));
    success('Clarification Sent', 'Your update is now visible to the assigned worker and Ajay Nehra (Admin).');
  };

  const handleSubmitFeedback = () => {
    if (!feedbackTarget) return;
    addFeedback({
      reportId: feedbackTarget.reportId,
      workOrderId: feedbackTarget.id,
      submittedByUserId: currentUser.id,
      submittedByName: currentUser.name,
      submittedByRole: currentUser.role,
      feedbackType: 'service_quality',
      originalValue: `${feedbackTarget.issue} (${feedbackTarget.department})`,
      correctedValue: fbRating,
      comment: fbComment.trim() || undefined,
    });
    success('Feedback Submitted', 'Thank you for sharing feedback on this repair.');
    setFeedbackTarget(null);
    setFbComment('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcoming Role-Specific Hero Banner */}
      {!listOnly ? (
        <div
          className="rounded-xl border border-[var(--border-subtle)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
          style={{ background: 'var(--gradient-secondary)' }}
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-primary)]">
              {isTeacher ? <BookOpen className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
              {isTeacher ? 'Faculty Maintenance Portal' : 'Student Maintenance Portal'} · {currentUser.designation}
            </div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Hello, {currentUser.name}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-xl">
              {isTeacher
                ? 'Report classroom, laboratory, or academic block maintenance issues via voice, audio, or text and follow technician progress in real time.'
                : 'Submit hostel or campus complaints in Hindi, English, or Hinglish and track assigned technicians until resolution.'}
            </p>
          </div>
          <Link to="/new-report" className="btn-primary py-2.5 px-5 flex-shrink-0 self-start md:self-center">
            <Mic className="w-4 h-4" /> Submit New Complaint
          </Link>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">My Submitted Complaints</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Showing complaints submitted by <strong>{currentUser.name}</strong> ({currentUser.email})
            </p>
          </div>
          <Link to="/new-report" className="btn-primary text-xs">
            <Mic className="w-3.5 h-3.5" /> Submit Complaint
          </Link>
        </div>
      )}

      {/* Minimal Metric Bar */}
      {!listOnly && (
        <div className="surface-card grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-4">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">My Voice Reports</p>
            <p className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1">{myReports.length}</p>
            <p className="text-[11px] text-[var(--text-muted)]">{myWorkOrders.length} work orders created</p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Active Requests</p>
            <p className="font-display text-2xl font-bold text-[#4E8B78] mt-1">{activeCount}</p>
            <p className="text-[11px] text-[var(--text-muted)]">Assigned or in progress</p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Clarifications Needed</p>
            <p className={`font-display text-2xl font-bold mt-1 ${clarificationCount > 0 ? 'text-[#D49A45]' : 'text-[var(--text-primary)]'}`}>
              {clarificationCount}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">Actionable follow-ups</p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Completed</p>
            <p className="font-display text-2xl font-bold text-[#3C8967] dark:text-[#62B18C] mt-1">{completedCount}</p>
            <p className="text-[11px] text-[var(--text-muted)]">Ready for feedback</p>
          </div>
        </div>
      )}

      {/* Main Content Layout: Complaints List + Recent Activity Rail */}
      <div className={`grid grid-cols-1 ${listOnly ? '' : 'lg:grid-cols-12'} gap-5 items-start`}>
        <div className={`${listOnly ? '' : 'lg:col-span-8'} space-y-4`}>
          {/* Search & Status Filter */}
          <div className="surface-card p-3 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Search your complaints, work order IDs, or issues..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select sm:w-48">
              <option value="all">All Statuses</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="assigned">Assigned</option>
              <option value="accepted">Accepted</option>
              <option value="in_progress">In Progress</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {filteredReports.length === 0 ? (
            <div className="surface-card p-12 text-center space-y-3">
              <FileText className="w-10 h-10 text-[var(--text-muted)] mx-auto" />
              <p className="font-medium text-sm text-[var(--text-primary)]">No complaints submitted yet</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Record a voice note or type your issue to generate and route work orders automatically.
              </p>
              <Link to="/new-report" className="btn-primary inline-flex text-xs">
                <Mic className="w-3.5 h-3.5" /> Submit Complaint
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredReports.map((report) => {
                const linkedOrders = myWorkOrders.filter(
                  (wo) => wo.reportId === report.id || report.linkedWorkOrderIds.includes(wo.id),
                );
                const isExpanded = expandedReportId === report.id || filteredReports.length <= 4;

                return (
                  <div key={report.id} className="surface-card p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1.5">
                          <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">{report.id}</span>
                          <ProcessingBadge status={report.processingStatus} />
                          <span className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {new Date(report.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">"{report.originalTranscript}"</p>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                          Normalized: {report.normalizedTranscript}
                        </p>
                      </div>
                      <button
                        onClick={() => setExpandedReportId(isExpanded && filteredReports.length > 4 ? null : report.id)}
                        className="btn-ghost text-xs flex-shrink-0"
                      >
                        {linkedOrders.length} Work Order(s)
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
                        {linkedOrders.map((wo) => {
                          const stepIdx = getStepIndex(wo.status);
                          const hasFeedback = state.feedback.some(
                            (f) => f.workOrderId === wo.id && f.submittedByUserId === currentUser.id,
                          );
                          return (
                            <div key={wo.id} className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-xs font-semibold text-[var(--text-secondary)]">{wo.id}</span>
                                  <span className="font-semibold text-sm text-[var(--text-primary)]">{wo.issue}</span>
                                  <DeptBadge dept={wo.department} />
                                  <PriorityBadge priority={wo.priority} />
                                </div>
                                <StatusBadge status={wo.status} />
                              </div>

                              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--text-secondary)]">
                                <span>Location: <strong className="text-[var(--text-primary)]">{wo.location || 'Unspecified'}</strong></span>
                                <span>Duration: <strong className="text-[var(--text-primary)]">{wo.duration || 'Unspecified'}</strong></span>
                                <span>Assigned Technician: <strong className="text-[var(--text-primary)]">{wo.assignedTo ?? 'Unassigned (Pending Admin)'}</strong></span>
                              </div>

                              {/* Status Timeline */}
                              {wo.status !== 'rejected' && (
                                <div className="grid grid-cols-5 gap-1.5 pt-1">
                                  {PROGRESS_STEPS.map((st, idx) => (
                                    <div key={st.label} className="space-y-1">
                                      <div
                                        className={`h-1.5 rounded-full transition-all ${
                                          idx <= stepIdx ? 'bg-[#183D35] dark:bg-[#78A891]' : 'bg-[var(--border-subtle)]'
                                        }`}
                                      />
                                      <p
                                        className={`text-[10px] text-center ${
                                          idx <= stepIdx
                                            ? 'text-[var(--accent-primary)] font-semibold'
                                            : 'text-[var(--text-muted)]'
                                        }`}
                                      >
                                        {st.label}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {wo.clarificationRequested && (
                                <div className="p-3 rounded-lg bg-[#D49A45]/12 border border-[#D49A45]/30 text-xs text-[var(--text-primary)] flex items-start gap-2">
                                  <AlertCircle className="w-4 h-4 text-[#D49A45] flex-shrink-0 mt-0.5" />
                                  <div>
                                    <p className="font-semibold">Clarification Requested</p>
                                    <p className="text-[var(--text-secondary)]">{wo.clarificationNote || 'Please provide additional location or issue details.'}</p>
                                  </div>
                                </div>
                              )}

                              {wo.progressNotes && wo.progressNotes.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[11px] font-semibold text-[var(--text-secondary)]">Technician Updates</p>
                                  {wo.progressNotes.map((pn) => (
                                    <div key={pn.id} className="text-xs p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                                      <span className="font-semibold text-[var(--accent-primary)]">{pn.authorName}:</span>{' '}
                                      <span className="text-[var(--text-primary)]">{pn.note}</span>
                                      <span className="text-[10px] text-[var(--text-muted)] ml-2">({new Date(pn.createdAt).toLocaleString()})</span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {wo.completionEvidence && wo.completionEvidence.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-[11px] font-semibold text-[#3C8967] dark:text-[#62B18C] flex items-center gap-1">
                                    <ImageIcon className="w-3.5 h-3.5" /> Completion Proof
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    {wo.completionEvidence.map((ev) => (
                                      <div key={ev.id} className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs">
                                        {ev.dataUrl && <img src={ev.dataUrl} alt={ev.fileName} className="w-24 h-20 object-cover rounded mb-1" />}
                                        <p className="font-medium truncate max-w-[140px]">{ev.fileName}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {wo.clarificationReplies && wo.clarificationReplies.length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">Your Notes:</p>
                                  {wo.clarificationReplies.map((cr) => (
                                    <p key={cr.id} className="text-xs text-[var(--text-primary)] bg-[var(--bg-sage-tint)] px-2.5 py-1.5 rounded-lg">
                                      {cr.message} <span className="text-[10px] text-[var(--text-muted)]">({new Date(cr.createdAt).toLocaleString()})</span>
                                    </p>
                                  ))}
                                </div>
                              )}

                              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                {wo.status !== 'completed' && wo.status !== 'rejected' && (
                                  <div className="flex flex-1 gap-2">
                                    <input
                                      value={clarifyInputs[wo.id] ?? ''}
                                      onChange={(e) => setClarifyInputs((prev) => ({ ...prev, [wo.id]: e.target.value }))}
                                      placeholder="Provide clarification or extra details..."
                                      className="input text-xs flex-1"
                                    />
                                    <button onClick={() => handleSendClarification(wo.id)} className="btn-secondary text-xs whitespace-nowrap">
                                      <Send className="w-3.5 h-3.5" /> Send Info
                                    </button>
                                  </div>
                                )}

                                {wo.status === 'completed' && (
                                  hasFeedback ? (
                                    <span className="inline-flex items-center gap-1 text-xs text-[#3C8967] dark:text-[#62B18C] font-medium">
                                      <CheckCircle2 className="w-4 h-4" /> Feedback Submitted
                                    </span>
                                  ) : (
                                    <button onClick={() => setFeedbackTarget(wo)} className="btn-primary text-xs">
                                      <MessageSquare className="w-3.5 h-3.5" /> Submit Feedback
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Rail: Recent Complaint Activity */}
        {!listOnly && (
          <div className="lg:col-span-4 surface-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Recent Activity</h3>
              <span className="text-[11px] text-[var(--text-muted)]">Live updates</span>
            </div>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">No status activity yet.</p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5 pb-3 border-b last:border-b-0 border-[var(--border-subtle)]">
                    <div className="w-2 h-2 rounded-full bg-[#4E8B78] mt-1.5 flex-shrink-0" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[var(--text-secondary)]">{act.woId}</span>
                        <StatusBadge status={act.status} />
                      </div>
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">{act.issue}</p>
                      {act.note && <p className="text-[11px] text-[var(--text-secondary)]">{act.note}</p>}
                      <p className="text-[10px] text-[var(--text-muted)]">{new Date(act.changedAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Feedback Modal */}
      {feedbackTarget && (
        <Modal isOpen={true} onClose={() => setFeedbackTarget(null)} title={`Feedback for ${feedbackTarget.id}`} size="md">
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Issue: <strong className="text-[var(--text-primary)]">{feedbackTarget.issue}</strong> ({feedbackTarget.department})
            </p>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Resolution Rating</label>
              <select value={fbRating} onChange={(e) => setFbRating(e.target.value)} className="select">
                <option value="5 / 5 – Issue resolved satisfactorily">5 / 5 – Issue resolved satisfactorily</option>
                <option value="4 / 5 – Good work, minor delay">4 / 5 – Good work, minor delay</option>
                <option value="3 / 5 – Partially resolved">3 / 5 – Partially resolved</option>
                <option value="2 / 5 – Needs follow-up visit">2 / 5 – Needs follow-up visit</option>
                <option value="1 / 5 – Issue persists">1 / 5 – Issue persists</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Comments (optional)</label>
              <textarea
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                rows={3}
                className="input"
                placeholder="Share details about the repair quality or NLP extraction..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setFeedbackTarget(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleSubmitFeedback} className="btn-primary">Submit Feedback</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
