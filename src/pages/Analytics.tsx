import { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_LABELS, CATEGORY_LABELS } from '../types';

const PALETTE = ['#183D35', '#4E8B78', '#78A891', '#D58B58', '#D49A45', '#C65C55', '#5D7B6F'];

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--bg-card)',
  borderColor: 'var(--border-subtle)',
  borderRadius: '8px',
  fontSize: '12px',
  color: 'var(--text-primary)',
};

export default function Analytics() {
  const { state } = useApp();
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [referenceTime] = useState(() => Date.now());

  const { filteredReports, filteredOrders } = useMemo(() => {
    const isInRange = (isoDate: string) => {
      if (dateRange === 'all') return true;
      const d = new Date(isoDate).getTime();
      if (dateRange === '7d') return d >= referenceTime - 7 * 86400000;
      if (dateRange === '30d') return d >= referenceTime - 30 * 86400000;
      if (dateRange === 'custom') {
        const dayStr = isoDate.substring(0, 10);
        if (startDate && dayStr < startDate) return false;
        if (endDate && dayStr > endDate) return false;
        return true;
      }
      return true;
    };

    return {
      filteredReports: state.reports.filter((r) => isInRange(r.createdAt)),
      filteredOrders: state.workOrders.filter((wo) => isInRange(wo.createdAt)),
    };
  }, [state.reports, state.workOrders, dateRange, startDate, endDate, referenceTime]);

  const reportsOverTime = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of filteredReports) {
      const d = r.createdAt.substring(0, 10);
      counts[d] = (counts[d] ?? 0) + 1;
    }
    return Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));
  }, [filteredReports]);

  const deptData = useMemo(() => {
    const dist: Record<string, number> = {};
    for (const wo of filteredOrders) dist[wo.department] = (dist[wo.department] ?? 0) + 1;
    return Object.entries(dist).map(([name, value]) => ({ name: name.replace(' Maintenance', ''), value }));
  }, [filteredOrders]);

  const categoryData = useMemo(() => {
    const dist: Record<string, number> = {};
    for (const wo of filteredOrders) dist[wo.category] = (dist[wo.category] ?? 0) + 1;
    return Object.entries(dist).map(([cat, value]) => ({ name: CATEGORY_LABELS[cat] ?? cat, value }));
  }, [filteredOrders]);

  const statusData = useMemo(() => {
    const dist: Record<string, number> = {};
    for (const wo of filteredOrders) dist[wo.status] = (dist[wo.status] ?? 0) + 1;
    return Object.entries(dist).map(([status, value]) => ({
      name: STATUS_LABELS[status as keyof typeof STATUS_LABELS] ?? status,
      value,
    }));
  }, [filteredOrders]);

  const priorityData = useMemo(() => {
    const dist: Record<string, number> = {};
    for (const wo of filteredOrders) dist[wo.priority] = (dist[wo.priority] ?? 0) + 1;
    return Object.entries(dist).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));
  }, [filteredOrders]);

  const locationDist = useMemo(() => {
    const dist: Record<string, number> = {};
    for (const wo of filteredOrders) {
      if (wo.location) dist[wo.location] = (dist[wo.location] ?? 0) + 1;
    }
    return Object.entries(dist)
      .sort(([, a], [, b]) => b - a)
      .map(([location, count]) => ({ location, count }));
  }, [filteredOrders]);

  const avgConf = filteredOrders.length
    ? Math.round(filteredOrders.reduce((s, w) => s + w.confidence, 0) / filteredOrders.length)
    : 0;
  const completedCount = filteredOrders.filter((wo) => wo.status === 'completed').length;
  const completionRate = filteredOrders.length ? Math.round((completedCount / filteredOrders.length) * 100) : 0;
  const duplicateCount = filteredOrders.filter((wo) => wo.duplicateMatches.length > 0).length;
  const lowConfCount = filteredOrders.filter((wo) => wo.confidence < state.settings.confidenceThreshold).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Analytics</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">Live metrics computed from stored campus reports and work orders.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
          <select value={dateRange} onChange={(e) => setDateRange(e.target.value as typeof dateRange)} className="select w-36 text-xs">
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="custom">Custom Range</option>
          </select>
          {dateRange === 'custom' && (
            <>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input w-36 text-xs" />
              <span className="text-xs text-[var(--text-muted)]">to</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input w-36 text-xs" />
            </>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="surface-card grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
        {[
          { label: 'Reports', value: filteredReports.length },
          { label: 'Work Orders', value: filteredOrders.length },
          { label: 'Avg Confidence', value: `${avgConf}%` },
          { label: 'Completion', value: `${completionRate}%`, cls: 'text-[#3C8967] dark:text-[#62B18C]' },
          { label: 'Duplicates', value: duplicateCount, cls: 'text-[#D58B58]' },
          { label: 'Low Conf.', value: lowConfCount, cls: 'text-[#D49A45]' },
          { label: 'Flagged', value: filteredOrders.filter((wo) => wo.flaggedForReview).length },
          { label: 'Feedback', value: state.feedback.length },
        ].map((item) => (
          <div key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">{item.label}</p>
            <p className={`font-display text-2xl font-bold mt-1 ${item.cls ?? 'text-[var(--text-primary)]'}`}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">Reports Over Time</h3>
          {reportsOverTime.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={reportsOverTime}>
                <defs>
                  <linearGradient id="sageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4E8B78" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#4E8B78" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#747D75' }} axisLine={false} tickLine={false} tickFormatter={(v) => String(v).substring(5)} />
                <YAxis tick={{ fontSize: 11, fill: '#747D75' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="count" stroke="#183D35" fill="url(#sageGrad)" strokeWidth={2} name="Reports" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <p className="text-center text-xs text-[var(--text-muted)] py-16">No data in range</p>}
        </div>

        <div className="surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">Department Distribution</h3>
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deptData} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11, fill: '#747D75' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#747D75' }} axisLine={false} tickLine={false} width={90} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="value" fill="#183D35" radius={[0, 6, 6, 0]} barSize={16} name="Work Orders" />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-center text-xs text-[var(--text-muted)] py-16">No data in range</p>}
        </div>

        <div className="surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">Category Distribution</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categoryData}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#747D75' }} axisLine={false} tickLine={false} angle={-22} textAnchor="end" height={55} />
                <YAxis tick={{ fontSize: 11, fill: '#747D75' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="value" fill="#4E8B78" radius={[6, 6, 0, 0]} barSize={22} name="Work Orders" />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-center text-xs text-[var(--text-muted)] py-16">No data in range</p>}
        </div>

        <div className="surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">Priority Breakdown</h3>
          {priorityData.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={priorityData} cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={2} dataKey="value">
                    {priorityData.map((_, i) => (
                      <Cell key={i} fill={PALETTE[(i + 2) % PALETTE.length]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="w-full sm:w-40 space-y-2">
                {priorityData.map((p, i) => (
                  <div key={p.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PALETTE[(i + 2) % PALETTE.length] }} />
                      {p.name}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">{p.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="text-center text-xs text-[var(--text-muted)] py-16">No data in range</p>}
        </div>
      </div>

      {/* Status + Frequently Reported Locations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">Status Distribution</h3>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statusData}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#747D75' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#747D75' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="value" fill="#D58B58" radius={[6, 6, 0, 0]} barSize={24} name="Count" />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-center text-xs text-[var(--text-muted)] py-16">No data in range</p>}
        </div>

        <div className="lg:col-span-6 surface-card p-5">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] mb-4">Frequently Reported Locations</h3>
          {locationDist.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-12 text-center">No location data in range</p>
          ) : (
            <div className="space-y-2.5">
              {locationDist.slice(0, 8).map(({ location, count }) => (
                <div key={location} className="flex items-center gap-3">
                  <span className="text-xs text-[var(--text-primary)] w-44 truncate">{location}</span>
                  <div className="flex-1 bg-[var(--bg-subtle)] rounded-full h-2 overflow-hidden">
                    <div className="bg-[#4E8B78] h-full rounded-full" style={{ width: `${(count / locationDist[0].count) * 100}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-[var(--text-secondary)] w-6 text-right">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
