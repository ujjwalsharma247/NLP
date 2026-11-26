import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, ArrowUpDown, LayoutGrid, List, ClipboardList, Eye } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { StatusBadge, PriorityBadge, ConfidenceBadge, DeptBadge, RoleBadge } from '../components/ui/Badge';
import { isWorkOrderOverdue, isWorkOrderUnassigned } from '../store/storage';
import type { Priority } from '../types';
import { STATUS_LABELS, PRIORITY_LABELS } from '../types';
import Modal from '../components/ui/Modal';
import WorkOrderDetail from '../components/WorkOrderDetail';

type SortKey = 'createdAt' | 'priority' | 'confidence' | 'status' | 'issue';
const PRIORITY_ORDER: Record<Priority, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export default function WorkOrders() {
  const { state } = useApp();
  const { id } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [modalId, setModalId] = useState<string | null>(null);
  const selectedId = id ?? modalId;

  const handleCloseModal = () => {
    setModalId(null);
    if (id) navigate('/work-orders');
  };

  const depts = [...new Set(state.workOrders.map((wo) => wo.department))];

  const filtered = state.workOrders
    .filter((wo) => {
      const matchSearch =
        !search ||
        wo.issue.toLowerCase().includes(search.toLowerCase()) ||
        wo.id.toLowerCase().includes(search.toLowerCase()) ||
        wo.location.toLowerCase().includes(search.toLowerCase()) ||
        wo.submittedByName.toLowerCase().includes(search.toLowerCase()) ||
        wo.department.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || wo.status === statusFilter;
      const matchDept = deptFilter === 'all' || wo.department === deptFilter;
      const matchPriority = priorityFilter === 'all' || wo.priority === priorityFilter;
      return matchSearch && matchStatus && matchDept && matchPriority;
    })
    .sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'priority') cmp = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      else if (sortKey === 'confidence') cmp = a.confidence - b.confidence;
      else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortKey === 'issue') cmp = a.issue.localeCompare(b.issue);
      else cmp = a.createdAt.localeCompare(b.createdAt);
      return sortAsc ? cmp : -cmp;
    });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Work Orders</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">{state.workOrders.length} total · {filtered.length} shown</p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewMode === 'table' ? 'bg-[var(--bg-sage-tint)] text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
            }`}
            title="Table view"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('card')}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewMode === 'card' ? 'bg-[var(--bg-sage-tint)] text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
            }`}
            title="Card view"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search ID, issue, reporter, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select">
          <option value="all">All Statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="select">
          <option value="all">All Departments</option>
          {depts.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="select">
          <option value="all">All Priorities</option>
          {Object.entries(PRIORITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card p-16 text-center">
          <ClipboardList className="w-10 h-10 text-[var(--text-muted)] mx-auto mb-3" />
          <p className="text-sm font-medium text-[var(--text-primary)]">No work orders found</p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)]">
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">ID</th>
                  <th className="text-left px-4 py-3 font-medium cursor-pointer hover:text-[var(--text-primary)]" onClick={() => toggleSort('issue')}>
                    Issue & Assignee <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
                  </th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Reporter</th>
                  <th className="text-left px-4 py-3 font-medium whitespace-nowrap">Location</th>
                  <th className="text-left px-4 py-3 font-medium">Dept</th>
                  <th className="text-left px-4 py-3 font-medium cursor-pointer hover:text-[var(--text-primary)] whitespace-nowrap" onClick={() => toggleSort('priority')}>
                    Priority <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
                  </th>
                  <th className="text-left px-4 py-3 font-medium cursor-pointer hover:text-[var(--text-primary)] whitespace-nowrap" onClick={() => toggleSort('status')}>
                    Status <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
                  </th>
                  <th className="text-left px-4 py-3 font-medium cursor-pointer hover:text-[var(--text-primary)] whitespace-nowrap" onClick={() => toggleSort('confidence')}>
                    Conf. <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
                  </th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((wo) => (
                  <tr
                    key={wo.id}
                    className={`hover:bg-[var(--bg-subtle)] transition-colors ${
                      wo.flaggedForReview ? 'bg-[#D49A45]/[0.04]' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5 font-mono text-xs text-[var(--accent-primary)] whitespace-nowrap">
                      {wo.id}
                    </td>
                    <td className="px-4 py-3.5 max-w-[220px]">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-medium text-[var(--text-primary)]">{wo.issue}</p>
                        {isWorkOrderOverdue(wo) && (
                          <span className="badge bg-[#C65C55]/12 text-[#A7443E] border-[#C65C55]/30 text-[10px]">Overdue</span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                        {wo.assignedTo ? `→ ${wo.assignedTo}` : 'Unassigned'}
                        {wo.duration ? ` · ${wo.duration}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      <span className="text-[var(--text-primary)] font-medium block">{wo.submittedByName}</span>
                      <RoleBadge role={wo.submittedByRole} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] whitespace-nowrap max-w-[140px]">
                      <span className="truncate block">{wo.location || 'Unspecified'}</span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><DeptBadge dept={wo.department} /></td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><PriorityBadge priority={wo.priority} /></td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><StatusBadge status={wo.status} /></td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <ConfidenceBadge confidence={wo.confidence} threshold={state.settings.confidenceThreshold} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button onClick={() => setModalId(wo.id)} className="btn-ghost text-xs">
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((wo) => (
            <div
              key={wo.id}
              onClick={() => setModalId(wo.id)}
              className="surface-card p-4 hover:border-[var(--accent-secondary)] transition-colors cursor-pointer space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <PriorityBadge priority={wo.priority} />
                <StatusBadge status={wo.status} />
              </div>
              <div>
                <h3 className="font-display font-semibold text-[var(--text-primary)] text-sm">{wo.issue}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {wo.location || 'Location unspecified'} · {wo.submittedByName}
                </p>
              </div>
              <div className="flex items-center justify-between">
                <DeptBadge dept={wo.department} />
                <ConfidenceBadge confidence={wo.confidence} threshold={state.settings.confidenceThreshold} />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <span className="font-mono">{wo.id}</span>
                <span>{isWorkOrderUnassigned(wo) ? 'Unassigned' : wo.assignedTo ?? ''}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedId && (
        <Modal isOpen={true} onClose={handleCloseModal} title={`Work Order — ${selectedId}`} size="2xl">
          <WorkOrderDetail workOrderId={selectedId} onClose={handleCloseModal} />
        </Modal>
      )}
    </div>
  );
}
