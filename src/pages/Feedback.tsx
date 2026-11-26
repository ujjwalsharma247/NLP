import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { FeedbackType } from '../types';

const FEEDBACK_TYPES: { value: FeedbackType; label: string; desc: string }[] = [
  { value: 'transcription', label: 'Transcription Error', desc: 'Speech-to-text was inaccurate or missing words' },
  { value: 'classification', label: 'Wrong Classification', desc: 'Issue was assigned to wrong department or category' },
  { value: 'segmentation', label: 'Segmentation Issue', desc: 'Issues were merged or split incorrectly' },
  { value: 'location', label: 'Wrong Location', desc: 'Location was incorrectly extracted or missing' },
  { value: 'duplicate_detection', label: 'Duplicate Detection', desc: 'Duplicate was missed or wrongly flagged' },
  { value: 'service_quality', label: 'Resolution / Service Quality', desc: 'Feedback after maintenance completion' },
  { value: 'other', label: 'Other', desc: 'Other feedback or general comment' },
];

export default function FeedbackPage() {
  const { state, addFeedback } = useApp();
  const { currentUser } = useAuth();
  const { success, error } = useToast();

  const isAdmin = currentUser?.role === 'admin';
  const visibleReports = isAdmin
    ? state.reports
    : state.reports.filter((r) => r.submittedByUserId === currentUser?.id);
  const visibleOrders = isAdmin
    ? state.workOrders
    : state.workOrders.filter((wo) => wo.submittedByUserId === currentUser?.id);
  const visibleFeedback = isAdmin
    ? state.feedback
    : state.feedback.filter((fb) => fb.submittedByUserId === currentUser?.id);

  const [feedbackType, setFeedbackType] = useState<FeedbackType>('classification');
  const [reportId, setReportId] = useState('');
  const [workOrderId, setWorkOrderId] = useState('');
  const [originalValue, setOriginalValue] = useState('');
  const [correctedValue, setCorrectedValue] = useState('');
  const [comment, setComment] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!originalValue.trim() || !correctedValue.trim()) {
      error('Missing Fields', 'Please fill in original and corrected values.');
      return;
    }
    addFeedback({
      reportId: reportId || undefined,
      workOrderId: workOrderId || undefined,
      submittedByUserId: currentUser?.id,
      submittedByName: currentUser?.name,
      submittedByRole: currentUser?.role,
      feedbackType,
      originalValue: originalValue.trim(),
      correctedValue: correctedValue.trim(),
      comment: comment.trim() || undefined,
    });
    success('Feedback Submitted', 'Correction recorded in local storage.');
    setOriginalValue('');
    setCorrectedValue('');
    setComment('');
  };

  const typeCounts: Partial<Record<FeedbackType, number>> = {};
  for (const fb of visibleFeedback) {
    typeCounts[fb.feedbackType] = (typeCounts[fb.feedbackType] ?? 0) + 1;
  }

  const frequentOriginalValues = visibleFeedback.reduce<Record<string, number>>((acc, fb) => {
    acc[fb.originalValue] = (acc[fb.originalValue] ?? 0) + 1;
    return acc;
  }, {});

  const topOriginals = Object.entries(frequentOriginalValues)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Feedback & Corrections</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Submit corrections on transcription, classification, segmentation, location, duplicates, or service quality. Stored locally for review (no live model retraining).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">Submit Correction</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Feedback Type *</label>
              <select value={feedbackType} onChange={(e) => setFeedbackType(e.target.value as FeedbackType)} className="select">
                {FEEDBACK_TYPES.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">{FEEDBACK_TYPES.find((f) => f.value === feedbackType)?.desc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Report ID (optional)</label>
                <select value={reportId} onChange={(e) => setReportId(e.target.value)} className="select">
                  <option value="">— Select Report —</option>
                  {visibleReports.map((r) => <option key={r.id} value={r.id}>{r.id}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Work Order ID (optional)</label>
                <select value={workOrderId} onChange={(e) => setWorkOrderId(e.target.value)} className="select">
                  <option value="">— Select Work Order —</option>
                  {visibleOrders.map((wo) => <option key={wo.id} value={wo.id}>{wo.id} – {wo.issue.substring(0, 28)}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Original Value *</label>
              <input value={originalValue} onChange={(e) => setOriginalValue(e.target.value)} className="input" placeholder="What was the incorrect output or issue?" required />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Corrected Value / Rating *</label>
              <input value={correctedValue} onChange={(e) => setCorrectedValue(e.target.value)} className="input" placeholder="What should it have been?" required />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Additional Comments</label>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} className="input resize-none" placeholder="Any additional context..." />
            </div>

            <button type="submit" className="btn-primary w-full justify-center">
              <Send className="w-4 h-4" /> Submit Feedback
            </button>
          </form>
        </div>

        <div className="space-y-4">
          <div className="surface-card p-4">
            <h4 className="font-display font-semibold text-[var(--text-primary)] text-xs mb-3">Feedback Summary</h4>
            <div className="space-y-2">
              {FEEDBACK_TYPES.map(({ value, label }) => (
                <div key={value} className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{label}</span>
                  <span className="font-semibold text-[var(--accent-primary)]">{typeCounts[value] ?? 0}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex justify-between text-xs font-semibold">
              <span className="text-[var(--text-primary)]">Total</span>
              <span className="text-[var(--accent-primary)]">{visibleFeedback.length}</span>
            </div>
          </div>

          {topOriginals.length > 0 && (
            <div className="surface-card p-4">
              <h4 className="font-display font-semibold text-[var(--text-primary)] text-xs mb-3">Frequently Corrected Terms</h4>
              <div className="space-y-1.5">
                {topOriginals.map(([term, count]) => (
                  <div key={term} className="flex items-center gap-2 text-xs">
                    <span className="text-[var(--text-secondary)] flex-1 truncate">{term}</span>
                    <span className="font-medium text-[#D58B58]">{count}×</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="surface-subtle p-4">
            <h4 className="font-display font-semibold text-[var(--text-primary)] text-xs mb-1.5">Learning Insights</h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Feedback is collected locally to track Hinglish normalization gaps, campus location patterns, and post-repair satisfaction.
            </p>
          </div>
        </div>
      </div>

      {visibleFeedback.length > 0 && (
        <div className="surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">
            Feedback History ({visibleFeedback.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
                  <th className="text-left px-3 py-2.5 font-medium">ID</th>
                  <th className="text-left px-3 py-2.5 font-medium">Type</th>
                  <th className="text-left px-3 py-2.5 font-medium">Original</th>
                  <th className="text-left px-3 py-2.5 font-medium">Corrected</th>
                  <th className="text-left px-3 py-2.5 font-medium">Submitted By</th>
                  <th className="text-left px-3 py-2.5 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleFeedback.map((fb) => (
                  <tr key={fb.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                    <td className="px-3 py-2.5 font-mono text-xs text-[var(--text-muted)]">{fb.id.substring(0, 12)}</td>
                    <td className="px-3 py-2.5">
                      <span className="badge bg-[var(--bg-sage-tint)] text-[var(--accent-primary)] border border-[var(--border-subtle)] capitalize">
                        {fb.feedbackType.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 max-w-[160px]"><span className="truncate block text-xs text-[var(--text-secondary)]">{fb.originalValue}</span></td>
                    <td className="px-3 py-2.5 max-w-[160px]"><span className="truncate block text-xs font-medium text-[#3C8967] dark:text-[#62B18C]">{fb.correctedValue}</span></td>
                    <td className="px-3 py-2.5 text-xs text-[var(--text-secondary)]">{fb.submittedByName ?? 'User'}</td>
                    <td className="px-3 py-2.5 text-xs text-[var(--text-muted)] whitespace-nowrap">{new Date(fb.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
