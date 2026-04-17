import { useState, useRef, useEffect } from 'react';
import { HiOutlineMenuAlt2, HiOutlineBell, HiOutlineSearch, HiOutlineX } from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';

/**
 * Navbar Component
 * Top navigation bar with search, notifications, and user info.
 */
export default function Navbar({ onMenuToggle, title }) {
  const { user } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);

  // Close notifications when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Mock notifications array
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'New feature: Gamification is now live!', time: '10m ago', unread: true },
    { id: 2, text: 'Your task "Update Dashboard" was reviewed.', time: '1h ago', unread: true },
    { id: 3, text: 'Welcome to CloudPro!', time: '1d ago', unread: false },
  ]);

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, unread: false })));
  };

  const deleteNotification = (e, id) => {
    e.stopPropagation(); // Prevent dropdown from closing if the item itself becomes clickable later
    setNotifications(notifications.filter(n => n.id !== id));
  };

  return (
    <header className="app-navbar">
      <div className="navbar-left">
        <button
          className="btn btn-icon btn-ghost navbar-menu-btn"
          onClick={onMenuToggle}
          id="menu-toggle"
          aria-label="Toggle sidebar"
        >
          <HiOutlineMenuAlt2 size={22} />
        </button>
        {title && <h1 className="navbar-title">{title}</h1>}
      </div>

      <div className="navbar-right">
        <div className="navbar-search">
          <HiOutlineSearch className="navbar-search-icon" />
          <input
            type="text"
            placeholder="Search..."
            className="navbar-search-input"
            id="global-search"
          />
        </div>

        <div className="navbar-notif-container" ref={notificationRef}>
          <button 
            className="btn btn-icon btn-ghost navbar-notif" 
            id="notifications-btn"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <HiOutlineBell size={20} />
            {notifications.some(n => n.unread) && <span className="notif-dot"></span>}
          </button>
          
          {showNotifications && (
            <div className="dropdown-menu notifications-dropdown">
              <div className="dropdown-header">
                <h3>Notifications</h3>
                <span className="badge">
                  {notifications.filter(n => n.unread).length} New
                </span>
              </div>
              <div className="dropdown-body">
                {notifications.length > 0 ? (
                  notifications.map(notif => (
                    <div key={notif.id} className={`notif-item ${notif.unread ? 'unread' : ''}`}>
                      <div className="notif-icon">
                        <HiOutlineBell />
                      </div>
                      <div className="notif-content">
                        <p>{notif.text}</p>
                        <span className="time">{notif.time}</span>
                      </div>
                      <button 
                        className="btn-icon btn-ghost notif-delete" 
                        onClick={(e) => deleteNotification(e, notif.id)}
                        title="Delete notification"
                      >
                        <HiOutlineX size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="no-notifications">No new notifications</p>
                )}
              </div>
              <div className="dropdown-footer">
                <button className="btn-link" onClick={markAllAsRead}>Mark all as read</button>
              </div>
            </div>
          )}
        </div>

        <div className="navbar-user-badge">
          <span className="navbar-user-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </span>
        </div>
      </div>

      <style>{`
        .navbar-left {
          display: flex;
          align-items: center;
          gap: var(--space-md);
        }
        .navbar-menu-btn {
          display: none;
          font-size: 1.25rem;
        }
        .navbar-title {
          font-family: var(--font-display);
          font-size: 1.125rem;
          font-weight: 600;
        }
        .navbar-right {
          display: flex;
          align-items: center;
          gap: var(--space-md);
        }
        .navbar-search {
          position: relative;
          display: flex;
          align-items: center;
        }
        .navbar-search-icon {
          position: absolute;
          left: 12px;
          color: var(--text-muted);
          font-size: 0.875rem;
        }
        .navbar-search-input {
          padding: 0.5rem 0.75rem 0.5rem 2.25rem;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-full);
          color: var(--text-primary);
          font-size: 0.875rem;
          width: 220px;
          outline: none;
          transition: all var(--transition-fast);
        }
        .navbar-search-input:focus {
          border-color: var(--accent-primary);
          width: 280px;
          box-shadow: 0 0 0 3px var(--accent-muted);
        }
        .navbar-search-input::placeholder {
          color: var(--text-muted);
        }
        .navbar-notif-container {
          position: relative;
        }
        .navbar-notif {
          position: relative;
          cursor: pointer;
        }
        .notif-dot {
          position: absolute;
          top: 6px;
          right: 6px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--gold-primary);
          border: 2px solid var(--bg-secondary);
        }
        .dropdown-menu.notifications-dropdown {
          position: absolute;
          top: 120%;
          right: -10px;
          width: 320px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
          z-index: 1000;
          animation: slideDown 0.2s ease-out forwards;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .dropdown-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem;
          border-bottom: 1px solid var(--border-color);
        }
        .dropdown-header h3 {
          margin: 0;
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
        }
        .dropdown-header .badge {
          background: var(--accent-muted);
          color: var(--accent-primary);
          padding: 0.125rem 0.5rem;
          border-radius: var(--radius-full);
          font-size: 0.75rem;
          font-weight: 600;
        }
        .dropdown-body {
          max-height: 300px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }
        .notif-item {
          display: flex;
          gap: 0.75rem;
          padding: 1rem;
          border-bottom: 1px solid var(--border-color);
          cursor: pointer;
          transition: background 0.2s ease;
        }
        .notif-item:last-child {
          border-bottom: none;
        }
        .notif-item:hover {
          background: var(--bg-primary);
        }
        .notif-item.unread .notif-content p {
          font-weight: 600;
          color: var(--text-primary);
        }
        .notif-icon {
          background: var(--accent-muted);
          color: var(--accent-primary);
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .notif-content {
          flex: 1;
          padding-right: 0.5rem;
        }
        .notif-content p {
          margin: 0 0 0.25rem 0;
          font-size: 0.875rem;
          color: var(--text-secondary);
          line-height: 1.4;
        }
        .notif-content .time {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .notif-delete {
          opacity: 0;
          width: 24px;
          height: 24px;
          min-height: 24px;
          border-radius: var(--radius-full);
          border: none;
          background: transparent;
          color: var(--text-muted);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all var(--transition-fast);
          align-self: flex-start;
          flex-shrink: 0;
        }
        .notif-item:hover .notif-delete {
          opacity: 1;
        }
        .notif-delete:hover {
          background: var(--status-error);
          color: var(--text-inverse);
        }
        .no-notifications {
          padding: 2rem 1rem;
          text-align: center;
          color: var(--text-muted);
          font-size: 0.875rem;
          margin: 0;
        }
        .dropdown-footer {
          padding: 0.75rem;
          border-top: 1px solid var(--border-color);
          text-align: center;
          background: var(--bg-primary);
        }
        .btn-link {
          background: none;
          border: none;
          color: var(--accent-primary);
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          padding: 0.25rem 0.5rem;
          border-radius: var(--radius-sm);
        }
        .btn-link:hover {
          background: var(--accent-muted);
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .navbar-user-badge {
          display: flex;
          align-items: center;
        }
        .navbar-user-avatar {
          width: 34px;
          height: 34px;
          border-radius: var(--radius-full);
          background: var(--gradient-gold);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-inverse);
          font-weight: 700;
          font-size: 0.8125rem;
        }
        @media (max-width: 768px) {
          .navbar-menu-btn {
            display: flex;
          }
          .navbar-search {
            display: none;
          }
        }
      `}</style>
    </header>
  );
}
