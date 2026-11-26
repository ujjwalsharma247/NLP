import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Bell, ChevronRight, ChevronDown, Search, LogOut, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isWorkOrderUnassigned } from '../../store/storage';
import { RoleBadge } from '../ui/Badge';

interface TopbarProps {
  onMenuClick: () => void;
  title: string;
}

export default function Topbar({ onMenuClick, title }: TopbarProps) {
  const { state, dispatch } = useApp();
  const { currentUser, loginAsUserId, logout } = useAuth();
  const { info } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  if (!currentUser) return null;

  const myNotifs = state.notifications.filter(
    (n) => n.targetUserId === currentUser.id || (!n.targetUserId && n.targetRole === currentUser.role),
  );
  const unreadCount = myNotifs.filter((n) => !n.read).length;
  const unassignedCount = state.workOrders.filter(isWorkOrderUnassigned).length;

  const demoSwitchUsers = state.users.filter((u) =>
    ['USR-ADMIN-1', 'USR-TEACHER-1', 'USR-STUDENT-1', 'USR-STUDENT-2', 'USR-STUDENT-3', 'USR-WORKER-1'].includes(u.id),
  );

  // Instant search results scoped strictly by user role permissions
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const searchMatches = trimmedSearch.length >= 2
    ? state.workOrders
        .filter((wo) => {
          if (currentUser.role === 'worker' && wo.assignedWorkerId !== currentUser.id) return false;
          if ((currentUser.role === 'student' || currentUser.role === 'teacher') && wo.submittedByUserId !== currentUser.id) return false;
          return (
            wo.id.toLowerCase().includes(trimmedSearch) ||
            wo.issue.toLowerCase().includes(trimmedSearch) ||
            wo.location.toLowerCase().includes(trimmedSearch) ||
            wo.department.toLowerCase().includes(trimmedSearch)
          );
        })
        .slice(0, 5)
    : [];

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmedSearch) return;
    if (currentUser.role === 'admin') {
      navigate(searchMatches[0] ? `/work-orders/${searchMatches[0].id}` : '/work-orders');
    } else if (currentUser.role === 'worker') {
      navigate('/worker-tasks');
    } else {
      navigate('/my-complaints');
    }
    setSearchQuery('');
  };

  const handleSwitchAccount = (userId: string) => {
    const u = loginAsUserId(userId);
    setShowProfileMenu(false);
    if (u) {
      info(`Switched account`, `${u.name} (${u.role.toUpperCase()})`);
      navigate('/');
    }
  };

  const initials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-30 h-14 bg-[var(--bg-card)]/90 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 lg:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] cursor-pointer"
          aria-label="Toggle Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumb + Title */}
        <div className="flex items-center gap-2 min-w-0 text-sm">
          <Link to="/" className="hidden sm:inline text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            Voice2Work
          </Link>
          <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
          <h2 className="font-display font-semibold text-[var(--text-primary)] truncate">{title}</h2>
          {location.pathname !== '/' && (
            <span className="hidden md:inline-flex text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
              {currentUser.role}
            </span>
          )}
        </div>
      </div>

      {/* Center/Right Search + Actions */}
      <div className="flex items-center gap-2.5">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block w-56 lg:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, issue, location..."
            className="input pl-8 py-1.5 text-xs bg-[var(--bg-subtle)]"
          />
          {searchMatches.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 card p-1.5 shadow-lg z-50">
              {searchMatches.map((wo) => (
                <button
                  key={wo.id}
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    if (currentUser.role === 'admin') navigate(`/work-orders/${wo.id}`);
                    else if (currentUser.role === 'worker') navigate('/worker-tasks');
                    else navigate('/my-complaints');
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] text-xs cursor-pointer"
                >
                  <p className="font-medium text-[var(--text-primary)] truncate">{wo.issue}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {wo.id} · {wo.location || 'Location unspecified'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </form>

        {currentUser.role === 'admin' && unassignedCount > 0 && (
          <Link
            to="/workers"
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D49A45]/12 text-[#9B6D22] dark:text-[#E5B869] border border-[#D49A45]/30 text-xs font-medium"
          >
            {unassignedCount} Unassigned
          </Link>
        )}

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setShowNotifs(!showNotifs); setShowProfileMenu(false); }}
            title="Notifications"
            className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors relative cursor-pointer"
          >
            <Bell className="w-4 h-4" strokeWidth={1.75} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#D58B58]" />
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 card p-3 shadow-xl z-50 animate-fade-in">
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-[var(--border-subtle)]">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={() =>
                      dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ', payload: { userId: currentUser.id, role: currentUser.role } })
                    }
                    className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {myNotifs.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-6 text-center">No notifications</p>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1.5">
                  {myNotifs.slice(0, 12).map((n) => (
                    <div
                      key={n.id}
                      onClick={() => dispatch({ type: 'MARK_NOTIFICATION_READ', payload: n.id })}
                      className={`p-2.5 rounded-lg text-xs cursor-pointer transition-colors ${
                        n.read
                          ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                          : 'bg-[var(--bg-sage-tint)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      }`}
                    >
                      <p className="font-medium">{n.title}</p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{n.message}</p>
                      <p className="text-[10px] text-[var(--text-muted)] mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile & Account Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => { setShowProfileMenu(!showProfileMenu); setShowNotifs(false); }}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <div className="w-6 h-6 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#131917] flex items-center justify-center text-[11px] font-semibold">
              {initials}
            </div>
            <span className="hidden sm:inline text-xs font-medium text-[var(--text-primary)] max-w-[130px] truncate">
              {currentUser.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-72 card p-2 shadow-xl z-50 animate-fade-in">
              <div className="px-2.5 py-2 border-b border-[var(--border-subtle)] mb-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{currentUser.name}</p>
                  <RoleBadge role={currentUser.role} />
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">{currentUser.email}</p>
              </div>

              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Switch Account
              </p>
              <div className="space-y-0.5 max-h-60 overflow-y-auto">
                {demoSwitchUsers.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => handleSwitchAccount(u.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                      u.id === currentUser.id
                        ? 'bg-[var(--bg-sage-tint)] font-semibold'
                        : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[var(--text-primary)] truncate flex items-center gap-1.5">
                        {u.id === currentUser.id && <UserCheck className="w-3 h-3 text-[var(--accent-primary)]" />}
                        {u.name}
                      </p>
                      <p className="text-[10px] text-[var(--text-secondary)] truncate">{u.email}</p>
                    </div>
                    <RoleBadge role={u.role} />
                  </button>
                ))}
              </div>

              <div className="border-t border-[var(--border-subtle)] mt-1.5 pt-1.5">
                <button
                  onClick={() => { setShowProfileMenu(false); logout(); navigate('/login'); }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#C65C55] hover:bg-[#C65C55]/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out to Login Page
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
