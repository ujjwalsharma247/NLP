import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../../context/AuthContext';

const PAGE_TITLES: Record<string, string> = {
  '/new-report': 'Submit Voice / Text Complaint',
  '/my-complaints': 'My Submitted Complaints',
  '/worker-tasks': 'Assigned Maintenance Tasks',
  '/reports': 'All Reports',
  '/work-orders': 'Work Orders',
  '/workers': 'Workers & Department Routing',
  '/duplicates': 'Duplicate Detection',
  '/verification': 'Verification & Review',
  '/analytics': 'Analytics',
  '/feedback': 'Feedback & Corrections',
  '/settings': 'Settings',
};

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { currentUser } = useAuth();

  const homeTitle =
    currentUser?.role === 'admin'
      ? 'Admin Dashboard'
      : currentUser?.role === 'worker'
      ? 'Worker Dashboard'
      : currentUser?.role === 'teacher'
      ? 'Teacher Dashboard'
      : 'Student Dashboard';

  const baseRoute = '/' + (location.pathname.split('/')[1] || '');
  const title = location.pathname === '/' ? homeTitle : PAGE_TITLES[location.pathname] ?? PAGE_TITLES[baseRoute] ?? 'Voice2Work';

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-app)]">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar title={title} onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
