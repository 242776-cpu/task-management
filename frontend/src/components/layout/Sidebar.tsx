import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Settings,
  Users,
  User,
  ChevronRight,
  Building2,
  Bot,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { useDepartments } from '../../hooks/useDepartments';

// Colour palette cycling for dynamically-added departments
const DEPT_COLORS = ['#f97316', '#6366f1', '#22c55e', '#f59e0b', '#a855f7', '#3b82f6', '#ec4899', '#14b8a6'];

function deptSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, '-');
}

const mainNav = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: ClipboardList, label: 'All Tasks', path: '/tasks' },
  { icon: Bot, label: 'AI Assistant', path: '/ai-assistant' },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: departments } = useDepartments();
  const isEmployee = user?.role === 'EMPLOYEE';

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div
          className="sidebar-logo"
          onClick={() => { navigate('/'); handleNavClick(); }}
          style={{ cursor: 'pointer' }}
        >
          <div className="sidebar-logo-icon" style={{ padding: 5, overflow: 'hidden' }}>
            <img src="/evernest-logo.png" alt="Evernest Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div className="sidebar-logo-text">
            <span className="sidebar-logo-name">Evernest</span>
            <span className="sidebar-logo-sub">
              {user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'Admin Dashboard' : user?.role === 'DEPARTMENT_HEAD' ? 'Team Lead Portal' : 'Employee Portal'}
            </span>
          </div>
        </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {/* Main links */}
        <span className="nav-section-label">Main</span>
        {mainNav
          .filter(item => !(isEmployee && item.path === '/tasks'))
          .map(({ icon: Icon, label, path }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={handleNavClick}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon"><Icon size={16} /></span>
              <span>{label}</span>
              <span className="nav-dot" />
            </NavLink>
          ))}

        {/* Departments — dynamic from API (Hidden for Employees) */}
        {!isEmployee && (
          <>
            <span className="nav-section-label" style={{ marginTop: 8 }}>
              {user?.role === 'DEPARTMENT_HEAD' ? 'My Department' : 'Departments'}
            </span>
            {(() => {
              const visibleDepartments = (departments || []).filter(dept => {
                if (user?.role === 'DEPARTMENT_HEAD') {
                  const ledIds = user.headedDepartments?.map(d => d.id) || [];
                  return ledIds.includes(dept.id) || dept.headId === user.id;
                }
                return true;
              });

              return visibleDepartments.length > 0 ? (
                visibleDepartments.map((dept, idx) => {
                  const color = DEPT_COLORS[idx % DEPT_COLORS.length];
                  const slug = deptSlug(dept.name);
                  return (
                    <NavLink
                      key={dept.id}
                      to={`/departments/${slug}`}
                      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                      style={({ isActive }) => isActive
                        ? ({ '--accent': color, '--accent-hover': color, '--accent-light': `${color}20`, '--border-accent': `${color}60` } as React.CSSProperties)
                        : {}
                      }
                    >
                      {dept.iconUrl ? (
                        <img
                          src={dept.iconUrl}
                          alt={dept.name}
                          style={{ width: 16, height: 16, objectFit: 'contain', borderRadius: 3, flexShrink: 0 }}
                          onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                        />
                      ) : (
                        <span className="nav-dept-dot" style={{ background: color }} />
                      )}
                      <span>{dept.name}</span>
                      <span className="nav-dot" style={{ background: color }} />
                    </NavLink>
                  );
                })
              ) : (
                <div style={{ padding: '8px 12px', fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={12} /> {user?.role === 'DEPARTMENT_HEAD' ? 'No department assigned' : 'No departments yet'}
                </div>
              );
            })()}
          </>
        )}

        {/* Settings & Admin Controls */}
        <span className="nav-section-label" style={{ marginTop: 8 }}>Management</span>
        {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD') && (
          <NavLink
            to="/team"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon"><Users size={16} /></span>
            <span>Team Members</span>
            <span className="nav-dot" />
          </NavLink>
        )}
        <NavLink
          to="/profile"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="nav-icon"><User size={16} /></span>
          <span>My Profile</span>
          <span className="nav-dot" />
        </NavLink>
      </nav>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-admin" onClick={() => { navigate('/profile'); handleNavClick(); }}>
          <div className="admin-avatar">
            {user?.name ? user.name[0].toUpperCase() : 'A'}
          </div>
          <div className="admin-info">
            <div className="admin-name">{user?.name || 'User'}</div>
            <div className="admin-role">
              {user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' ? 'Super Admin' : user?.role === 'DEPARTMENT_HEAD' ? 'Team Lead' : 'Employee'}
            </div>
          </div>
          <ChevronRight size={14} color="var(--text-muted)" />
        </div>
      </div>
    </aside>
    </>
  );
}

