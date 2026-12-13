import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { useAuth } from '../../context/AuthContext';

const pageMeta: Record<string, { title: string; subtitle?: string }> = {
  '/': { title: 'Dashboard', subtitle: 'Overview of all tasks & departments' },
  '/tasks': { title: 'All Tasks', subtitle: 'Track every task across the organization' },
  '/team': { title: 'Team Members', subtitle: 'Manage members in your organization' },
  '/profile': { title: 'My Profile', subtitle: 'Manage your account details and password' },
  '/departments/video-editing': { title: 'Video Editing', subtitle: 'Tasks assigned to the Video Editing team' },
  '/departments/development': { title: 'Development', subtitle: 'Tasks assigned to the Development team' },
  '/departments/seo': { title: 'SEO', subtitle: 'Tasks assigned to the SEO team' },
  '/departments/content-writing': { title: 'Content Writing', subtitle: 'Tasks assigned to the Content Writing team' },
  '/departments/graphics': { title: 'Graphics', subtitle: 'Tasks assigned to the Graphics team' },
  '/settings': { title: 'Settings', subtitle: 'Manage your workspace preferences' },
};

interface AppLayoutProps {
  onCreateTask?: () => void;
}

export function AppLayout({ onCreateTask }: AppLayoutProps) {
  const { user } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const userRoleTitle = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN'
    ? 'Admin Dashboard'
    : user?.role === 'DEPARTMENT_HEAD'
      ? 'Team Lead Portal'
      : 'Employee Portal';

  let meta = pageMeta[location.pathname];

  if (!meta && location.pathname.startsWith('/departments/')) {
    const slug = location.pathname.replace('/departments/', '');
    const formattedName = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    meta = { title: formattedName, subtitle: `Tasks assigned to the ${formattedName} department` };
  }

  if (!meta) {
    meta = { title: userRoleTitle, subtitle: '' };
  }

  return (
    <div className="app-shell">
      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <TopBar
        title={meta.title}
        subtitle={meta.subtitle}
        onCreateTask={onCreateTask}
        onMenuToggle={() => setSidebarOpen((prev) => !prev)}
      />
      <main className="main-content page-enter">
        <Outlet />
      </main>
    </div>
  );
}
