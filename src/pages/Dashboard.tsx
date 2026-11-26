import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Mic, Wrench, UserX, Clock
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  getDashboardMetrics, getDepartmentDistribution, getStatusDistribution,
  getCategoryDistribution, isWorkOrderOverdue
} from '../store/storage';
import { StatusBadge, PriorityBadge, DeptBadge, RoleBadge } from '../components/ui/Badge';
import { STATUS_LABELS, CATEGORY_LABELS } from '../types';

// Coordinated Forest Green, Sage, Muted Amber, Terracotta palette
const STATUS_CHART_COLORS: Record<string, string> = {
  pending_verification: '#D49A45',
  verified: '#4E8B78',
  assigned: '#78A891',
  accepted: '#5B9A86',
  in_progress: '#183D35',
  on_hold: '#D58B58',
  completed: '#3C8967',
  rejected: '#C65C55',
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-card)',
  borderColor: 'var(--border-subtle)',
  borderRadius: '8px',
  fontSize: '12px',
  color: 'var(--text-primary)',
  boxShadow: 'var(--shadow-sm)',
};

export default function Dashboard() {
  const { state } = useApp();
  const { currentUser } = useAuth();
  const metrics = getDashboardMetrics(state);
  const deptDist = getDepartmentDistribution(state);
  const statusDist = getStatusDistribution(state);
  const categoryDist = getCategoryDistribution(state);

  const studentReports = state.reports.filter((r) => r.submittedByRole === 'student').length;
  const teacherReports = state.reports.filter((r) => r.submittedByRole === 'teacher').length;

  const deptChartData = Object.entries(deptDist).map(([name, value]) => ({
    name: name.replace(' Maintenance', ''),
    value,
  }));
  const categoryChartData = Object.entries(categoryDist).map(([cat, value]) => ({
    name: CATEGORY_LABELS[cat] ?? cat,
    value,
  }));
  const statusChartData = Object.entries(statusDist).map(([status, value]) => ({
    name: STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status,
    value,
    status,
  }));

  const recentWorkOrders = [...state.workOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const recentReports = [...state.reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const urgentIssues = state.workOrders.filter(
    (wo) => (wo.priority === 'critical' || wo.priority === 'high') && wo.status !== 'completed' && wo.status !== 'rejected',
  );
  const workers = state.users.filter((u) => u.role === 'worker');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Campus Operations Overview · Signed in as <span className="text-[var(--text-primary)] font-semibold">{currentUser?.name ?? 'Ajay Nehra'}</span>
          </p>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-0.5">
            Maintenance Control Center
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/workers" className="btn-secondary text-xs">
            <Wrench className="w-3.5 h-3.5" /> Workers & Routing
          </Link>
          <Link to="/new-report" className="btn-primary text-xs">
            <Mic className="w-3.5 h-3.5" /> New Voice Report
          </Link>
        </div>
      </div>

      {/* Unassigned Alert Banner */}
      {metrics.unassigned > 0 && (
        <div className="p-3.5 rounded-xl bg-[#D49A45]/10 border border-[#D49A45]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <UserX className="w-4 h-4 text-[#9B6D22] dark:text-[#E5B869] flex-shrink-0" />
            <span className="text-[var(--text-primary)]">
              <strong>{metrics.unassigned} unassigned work order(s)</strong> and <strong>{metrics.overdue} overdue</strong> require routing attention.
            </span>
          </div>
          <Link to="/workers" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline flex items-center gap-1">
            Assign now <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Minimal Low-Weight KPI Strip */}
      <div className="surface-card grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        {[
          { label: 'Total Reports', value: metrics.totalReports, sub: `${studentReports} student · ${teacherReports} teacher`, to: '/reports' },
          { label: 'Work Orders', value: metrics.totalWorkOrders, sub: `${metrics.assigned + metrics.accepted} routed`, to: '/work-orders' },
          { label: 'In Progress', value: metrics.inProgress, sub: 'active on site', to: '/work-orders' },
          { label: 'Completed', value: metrics.completed, sub: 'resolved issues', to: '/work-orders', accent: 'text-[#3C8967] dark:text-[#62B18C]' },
          { label: 'Unassigned', value: metrics.unassigned, sub: `${metrics.overdue} overdue`, to: '/workers', accent: metrics.unassigned > 0 ? 'text-[#D49A45]' : undefined },
          { label: 'High / Critical', value: metrics.highPriority, sub: `${metrics.duplicates} dup matches`, to: '/duplicates', accent: metrics.critical > 0 ? 'text-[#C65C55]' : undefined },
        ].map((kpi) => (
          <Link
            key={kpi.label}
            to={kpi.to}
            className="p-4 hover:bg-[var(--bg-subtle)] transition-colors first:rounded-l-xl last:rounded-r-xl"
          >
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">{kpi.label}</p>
            <p className={`font-display text-2xl font-bold mt-1 ${kpi.accent ?? 'text-[var(--text-primary)]'}`}>
              {kpi.value}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">{kpi.sub}</p>
          </Link>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Department Workload */}
        <div className="lg:col-span-5 surface-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Department Workload</h3>
            <span className="text-[11px] text-[var(--text-secondary)]">{deptChartData.length} departments</span>
          </div>
          {deptChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deptChartData} layout="vertical" margin={{ left: 4, right: 12 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: '#747D75' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#747D75' }} axisLine={false} tickLine={false} width={92} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(78, 139, 120, 0.08)' }} />
                <Bar dataKey="value" fill="#183D35" radius={[0, 6, 6, 0]} barSize={16} name="Work Orders" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-xs text-[var(--text-muted)]">No data yet</div>
          )}
        </div>

        {/* Status Breakdown */}
        <div className="lg:col-span-4 surface-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Status Distribution</h3>
            <span className="text-[11px] text-[var(--text-secondary)]">{metrics.totalWorkOrders} orders</span>
          </div>
          {statusChartData.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={statusChartData} cx="50%" cy="50%" innerRadius={44} outerRadius={68} paddingAngle={2} dataKey="value">
                    {statusChartData.map((entry, i) => (
                      <Cell key={i} fill={STATUS_CHART_COLORS[entry.status] ?? '#4E8B78'} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="w-full sm:w-40 space-y-1.5 flex-shrink-0">
                {statusChartData.map((s) => (
                  <div key={s.status} className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 text-[var(--text-secondary)] truncate">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: STATUS_CHART_COLORS[s.status] ?? '#4E8B78' }} />
                      {s.name}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[180px] flex items-center justify-center text-xs text-[var(--text-muted)]">No data yet</div>
          )}
        </div>

        {/* Category Snapshot */}
        <div className="lg:col-span-3 surface-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Top Categories</h3>
            <Link to="/analytics" className="text-[11px] text-[var(--accent-primary)] hover:underline">Analytics →</Link>
          </div>
          <div className="space-y-2.5">
            {categoryChartData
              .sort((a, b) => b.value - a.value)
              .slice(0, 6)
              .map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-primary)] truncate">{cat.name}</span>
                    <span className="font-semibold text-[var(--text-secondary)]">{cat.value}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4E8B78]"
                      style={{ width: `${(cat.value / Math.max(...categoryChartData.map((c) => c.value), 1)) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Urgent + Worker Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Urgent Complaints */}
        <div className="lg:col-span-5 surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#C65C55]" /> Urgent Complaints
            </h3>
            <Link to="/work-orders" className="text-xs text-[var(--accent-primary)] hover:underline">View all</Link>
          </div>
          {urgentIssues.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">No active urgent complaints.</p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {urgentIssues.slice(0, 5).map((wo) => (
                <Link
                  key={wo.id}
                  to={`/work-orders/${wo.id}`}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={wo.priority} />
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate">{wo.issue}</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                      {wo.location || 'Location unspecified'} · {wo.assignedTo ?? 'Unassigned'}
                    </p>
                  </div>
                  <DeptBadge dept={wo.department} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Worker Performance Overview */}
        <div className="lg:col-span-7 surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Technician Performance Overview</h3>
            <Link to="/workers" className="text-xs text-[var(--accent-primary)] hover:underline">Manage routing →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="text-left py-2 font-medium">Technician</th>
                  <th className="text-left py-2 font-medium">Department</th>
                  <th className="text-center py-2 font-medium">Active</th>
                  <th className="text-center py-2 font-medium">Done</th>
                  <th className="text-center py-2 font-medium">Overdue</th>
                  <th className="text-right py-2 font-medium">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {workers.map((w) => {
                  const tasks = state.workOrders.filter((wo) => wo.assignedWorkerId === w.id);
                  const active = tasks.filter((t) => ['assigned', 'accepted', 'in_progress', 'on_hold'].includes(t.status)).length;
                  const done = tasks.filter((t) => t.status === 'completed').length;
                  const overdue = tasks.filter(isWorkOrderOverdue).length;
                  return (
                    <tr key={w.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                      <td className="py-2.5 font-medium text-[var(--text-primary)]">{w.name}</td>
                      <td className="py-2.5 text-[var(--text-secondary)]">{w.department}</td>
                      <td className="py-2.5 text-center font-medium">{active}</td>
                      <td className="py-2.5 text-center text-[#3C8967] dark:text-[#62B18C] font-semibold">{done}</td>
                      <td className="py-2.5 text-center">
                        <span className={overdue > 0 ? 'text-[#C65C55] font-semibold' : 'text-[var(--text-muted)]'}>{overdue}</span>
                      </td>
                      <td className="py-2.5 text-right">
                        <span className={`inline-flex items-center gap-1 text-[11px] ${w.available !== false ? 'text-[#3C8967] dark:text-[#62B18C]' : 'text-[#C65C55]'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${w.available !== false ? 'bg-[#3C8967]' : 'bg-[#C65C55]'}`} />
                          {w.available !== false ? 'Available' : 'Busy'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Work Orders & Recent Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Recent Work Orders</h3>
            <Link to="/work-orders" className="text-xs text-[var(--accent-primary)] hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="text-left py-2 font-medium">ID</th>
                  <th className="text-left py-2 font-medium">Issue</th>
                  <th className="text-left py-2 font-medium">Reporter</th>
                  <th className="text-left py-2 font-medium">Worker</th>
                  <th className="text-left py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {recentWorkOrders.map((wo) => (
                  <tr key={wo.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                    <td className="py-2.5 font-mono text-[var(--text-secondary)]">
                      <Link to={`/work-orders/${wo.id}`} className="hover:underline text-[var(--accent-primary)]">{wo.id}</Link>
                    </td>
                    <td className="py-2.5">
                      <p className="font-medium text-[var(--text-primary)] truncate max-w-[160px]">{wo.issue}</p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate max-w-[160px]">{wo.location || 'No location'}</p>
                    </td>
                    <td className="py-2.5 text-[var(--text-secondary)] whitespace-nowrap">{wo.submittedByName}</td>
                    <td className="py-2.5 text-[var(--text-secondary)] whitespace-nowrap">{wo.assignedTo ?? 'Unassigned'}</td>
                    <td className="py-2.5 whitespace-nowrap"><StatusBadge status={wo.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 surface-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">Recent Voice Reports</h3>
            <Link to="/reports" className="text-xs text-[var(--accent-primary)] hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {recentReports.map((rpt) => (
              <Link
                key={rpt.id}
                to={`/reports/${rpt.id}`}
                className="py-2.5 block hover:bg-[var(--bg-subtle)] -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)]">{rpt.id}</span>
                    <RoleBadge role={rpt.submittedByRole} />
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {new Date(rpt.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-primary)] truncate">"{rpt.originalTranscript}"</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  By {rpt.submittedByName} · {rpt.linkedWorkOrderIds.length} work order(s)
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
