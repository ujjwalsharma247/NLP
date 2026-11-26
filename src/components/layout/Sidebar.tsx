import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Mic, FileText, ClipboardList, AlertTriangle,
  CheckSquare, BarChart2, MessageSquare, Settings, PanelLeftClose, PanelLeftOpen,
  AudioWaveform, Moon, Sun, Wrench, LogOut
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { getDashboardMetrics, isWorkOrderUnassigned } from '../../store/storage';
import { RoleBadge } from '../ui/Badge';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }: SidebarProps) {
  const { isDark, toggleTheme } = useTheme();
  const { state } = useApp();
  const { currentUser, logout } = useAuth();
  const metrics = getDashboardMetrics(state);
  const location = useLocation();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const role = currentUser.role;
  const unassignedCount = state.workOrders.filter(isWorkOrderUnassigned).length;

  const workerActiveCount = role === 'worker'
    ? state.workOrders.filter((w) => w.assignedWorkerId === currentUser.id && w.status !== 'completed' && w.status !== 'rejected').length
    : 0;

  const ownActiveCount = (role === 'student' || role === 'teacher')
    ? state.workOrders.filter((w) => w.submittedByUserId === currentUser.id && w.status !== 'completed' && w.status !== 'rejected').length
    : 0;

  const navItems =
    role === 'admin'
      ? [
          { to: '/', icon: LayoutDashboard, label: 'Overview', badge: null },
          { to: '/new-report', icon: Mic, label: 'New Voice Report', badge: null },
          { to: '/reports', icon: FileText, label: 'All Reports', badge: null },
          { to: '/work-orders', icon: ClipboardList, label: 'Work Orders', badge: unassignedCount || null },
          { to: '/workers', icon: Wrench, label: 'Workers & Routing', badge: null },
          { to: '/verification', icon: CheckSquare, label: 'Verification', badge: metrics.flaggedForReview || null },
          { to: '/duplicates', icon: AlertTriangle, label: 'Duplicates', badge: metrics.duplicates || null },
          { to: '/analytics', icon: BarChart2, label: 'Analytics', badge: null },
          { to: '/feedback', icon: MessageSquare, label: 'Feedback', badge: null },
          { to: '/settings', icon: Settings, label: 'Settings', badge: null },
        ]
      : role === 'worker'
      ? [
          { to: '/', icon: LayoutDashboard, label: 'Workspace', badge: workerActiveCount || null },
          { to: '/worker-tasks', icon: Wrench, label: 'Assigned Tasks', badge: workerActiveCount || null },
        ]
      : [
          { to: '/', icon: LayoutDashboard, label: 'Overview', badge: ownActiveCount || null },
          { to: '/new-report', icon: Mic, label: 'Submit Complaint', badge: null },
          { to: '/my-complaints', icon: FileText, label: 'My Complaints', badge: null },
          { to: '/feedback', icon: MessageSquare, label: 'Feedback', badge: null },
        ];

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const initials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const sidebarContent = (
    <div
      className={`flex flex-col h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] transition-all duration-300 ${
        collapsed ? 'w-[68px]' : 'w-60'
      }`}
    >
      {/* Compact Brand Header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-white"
            style={{ background: 'var(--gradient-primary)' }}
          >
            <AudioWaveform className="w-4 h-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <h1 className="font-display font-bold text-[var(--text-primary)] text-sm leading-tight truncate">
                Voice2Work
              </h1>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">IIIT Kota · AIP303</p>
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            onClick={() => setCollapsed(true)}
            className="hidden lg:flex p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
        {navItems.map(({ to, icon: Icon, label, badge }) => {
          const isActive = to === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(to);

          return (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`sidebar-link ${isActive ? 'active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title={collapsed ? label : undefined}
            >
              <Icon className="w-4 h-4 flex-shrink-0" strokeWidth={1.75} />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate">{label}</span>
                  {badge !== null && (
                    <span className="ml-auto bg-[var(--bg-sage-tint)] text-[var(--accent-primary)] text-[11px] font-semibold px-1.5 py-0.5 rounded-md">
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Controls + Profile */}
      <div className="border-t border-[var(--border-subtle)] p-2.5 space-y-1.5">
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className="sidebar-link w-full justify-center hidden lg:flex"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}

        <button
          onClick={toggleTheme}
          className={`sidebar-link w-full ${collapsed ? 'justify-center px-2' : ''}`}
          title={isDark ? 'Switch to Warm Ivory' : 'Switch to Dark Theme'}
        >
          {isDark ? <Sun className="w-4 h-4" strokeWidth={1.75} /> : <Moon className="w-4 h-4" strokeWidth={1.75} />}
          {!collapsed && <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>}
        </button>

        {!collapsed ? (
          <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[var(--bg-sage-tint)] text-[var(--accent-primary)] flex items-center justify-center text-xs font-bold flex-shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{currentUser.name}</p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  {currentUser.department ? `${currentUser.department}` : currentUser.email}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border-subtle)]">
              <RoleBadge role={currentUser.role} />
              <button
                onClick={handleLogout}
                className="text-[11px] font-medium text-[#C65C55] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" /> Sign out
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            className="sidebar-link w-full justify-center px-2 text-[#C65C55]"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden lg:flex flex-col h-screen sticky top-0">
        {sidebarContent}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-[#171D1B]/45" onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 z-50 animate-slide-in">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
