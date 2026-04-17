import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  HiOutlineViewGrid,
  HiOutlineFolder,
  HiOutlineClipboardList,
  HiOutlineChartBar,
  HiOutlineUsers,
  HiOutlineLogout,
  HiOutlineChevronLeft,
  HiOutlineCog,
} from 'react-icons/hi';

/**
 * Sidebar Component
 * Displays navigation links scoped by user role.
 * Admins see all links; regular users don't see Admin or Analytics.
 */
export default function Sidebar({ isOpen, onClose }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
    { path: '/projects', icon: HiOutlineFolder, label: 'Projects' },
    { path: '/tasks', icon: HiOutlineClipboardList, label: 'Tasks' },
    ...(isAdmin
      ? [
          { path: '/analytics', icon: HiOutlineChartBar, label: 'Analytics' },
          { path: '/admin', icon: HiOutlineUsers, label: 'Team' },
        ]
      : []),
  ];

  return (
    <aside className={`app-sidebar ${isOpen ? 'open' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <span className="text-gradient-gold">☁</span>
        </div>
        <div className="sidebar-logo-text">
          <h2 className="text-gradient-gold">CloudPro</h2>
          <span className="sidebar-plan">{user?.tenantName || 'Organization'}</span>
        </div>
        <button className="sidebar-close-btn btn-icon btn-ghost" onClick={onClose}>
          <HiOutlineChevronLeft />
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
            onClick={() => window.innerWidth <= 768 && onClose()}
          >
            <item.icon className="sidebar-link-icon" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Profile & Logout */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{user?.name}</span>
            <span className={`badge ${user?.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
              {user?.role}
            </span>
          </div>
        </div>
        <button className="btn btn-ghost sidebar-logout" onClick={handleLogout}>
          <HiOutlineLogout />
          <span>Logout</span>
        </button>
      </div>

      <style>{`
        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: var(--space-lg) var(--space-xl);
          border-bottom: 1px solid var(--border-color);
        }
        .sidebar-logo-icon {
          font-size: 1.75rem;
          line-height: 1;
        }
        .sidebar-logo-text h2 {
          font-family: var(--font-display);
          font-size: 1.25rem;
          font-weight: 800;
          line-height: 1.2;
        }
        .sidebar-plan {
          font-size: 0.75rem;
          color: var(--text-muted);
          display: block;
          max-width: 130px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .sidebar-close-btn {
          display: none;
          margin-left: auto;
          font-size: 1.25rem;
        }
        .sidebar-nav {
          flex: 1;
          padding: var(--space-md) var(--space-md);
          display: flex;
          flex-direction: column;
          gap: 2px;
          overflow-y: auto;
        }
        .sidebar-link {
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: 0.65rem var(--space-md);
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          font-size: 0.9375rem;
          font-weight: 500;
          transition: all var(--transition-fast);
          text-decoration: none;
        }
        .sidebar-link:hover {
          background: var(--accent-muted);
          color: var(--accent-primary);
        }
        .sidebar-link-active {
          background: var(--accent-muted);
          color: var(--accent-primary);
          font-weight: 600;
        }
        .sidebar-link-active::before {
          content: '';
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 3px;
          height: 24px;
          background: var(--accent-primary);
          border-radius: 0 4px 4px 0;
        }
        .sidebar-link-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
        }
        .sidebar-footer {
          padding: var(--space-md) var(--space-xl);
          border-top: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }
        .sidebar-user {
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: var(--space-sm) 0;
        }
        .sidebar-avatar {
          width: 36px;
          height: 36px;
          border-radius: var(--radius-full);
          background: var(--gradient-accent);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-inverse);
          font-weight: 700;
          font-size: 0.875rem;
          flex-shrink: 0;
        }
        .sidebar-user-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .sidebar-user-name {
          font-size: 0.875rem;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .sidebar-logout {
          width: 100%;
          justify-content: flex-start;
          color: var(--text-muted);
          font-size: 0.875rem;
          padding: 0.5rem var(--space-sm);
        }
        .sidebar-logout:hover {
          color: var(--status-error);
          background: rgba(248, 113, 113, 0.1);
        }
        @media (max-width: 768px) {
          .sidebar-close-btn {
            display: flex;
          }
        }
      `}</style>
    </aside>
  );
}
