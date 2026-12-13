import { Plus, LogOut, User, Sun, Moon, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { NotificationDropdown } from '../notification/NotificationDropdown';

interface TopBarProps {
  title: string;
  subtitle?: string;
  onCreateTask?: () => void;
  onMenuToggle?: () => void;
}

export function TopBar({ title, subtitle, onCreateTask, onMenuToggle }: TopBarProps) {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const canCreateTask = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'DEPARTMENT_HEAD';

  return (
    <header className="topbar">
      {/* Mobile Sidebar Toggle */}
      {onMenuToggle && (
        <button
          type="button"
          className="topbar-btn topbar-menu-btn"
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
          title="Menu"
        >
          <Menu size={18} />
        </button>
      )}

      {/* Page title */}
      <div className="topbar-title">
        <h1>{title}</h1>
        {subtitle && <div className="topbar-subtitle">{subtitle}</div>}
      </div>

      {/* Actions */}
      <div className="topbar-actions">
        {/* Theme Toggle */}
        <button
          type="button"
          className="topbar-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Notification Bell */}
        <NotificationDropdown />

        {/* User Badge */}
        <div className="topbar-user-pill">
          <User size={14} color="var(--accent)" />
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{user?.name}</span>
          <span style={{
            fontSize: 10,
            padding: '2px 7px',
            borderRadius: 6,
            background: 'var(--accent)',
            color: 'var(--accent-contrast)',
            fontWeight: 700,
          }}>
            {user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'ADMIN' : user?.role === 'DEPARTMENT_HEAD' ? 'TEAM LEAD' : 'EMPLOYEE'}
          </span>
        </div>

        {/* Create Task (For Admins and Team Leads) */}
        {canCreateTask && (
          <button
            id="topbar-create-task-btn"
            className="topbar-create-btn"
            onClick={onCreateTask}
          >
            <Plus size={16} />
            New Task
          </button>
        )}

        {/* Logout */}
        <button
          id="topbar-logout-btn"
          className="topbar-btn"
          title="Sign out"
          aria-label="Sign out"
          onClick={handleLogout}
          style={{ color: 'var(--red)' }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
