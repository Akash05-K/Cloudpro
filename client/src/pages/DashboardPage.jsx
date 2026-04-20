import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import {
  HiOutlineFolder,
  HiOutlineClipboardList,
  HiOutlineUsers,
  HiOutlineCheckCircle,
  HiOutlinePlusCircle,
  HiOutlineLightningBolt,
  HiOutlineArrowRight,
} from 'react-icons/hi';

/**
 * DashboardPage
 * Displays tenant-scoped summary stats, recent tasks, and quick actions.
 */
export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ projects: 0, tasks: 0, users: 0, completionRate: 0 });
  const [recentTasks, setRecentTasks] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const promises = [
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/auth/users')
      ];

      if (isAdmin) {
        promises.push(api.get('/analytics'));
      }

      const results = await Promise.all(promises);
      const projects = results[0].data.data || [];
      const tasks = results[1].data.data || [];
      const usersData = results[2].data.data || [];
      
      // Sort users by XP for scoreboard
      const sortedUsers = [...usersData].sort((a, b) => (b.xp || 0) - (a.xp || 0)).slice(0, 5);
      setLeaderboard(sortedUsers);
      
      let analyticsData = null;
      if (isAdmin && results[3]) {
        analyticsData = results[3].data.data;
      }

      const completedTasks = tasks.filter(t => t.status === 'done').length;
      const computedCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

      setStats({
        projects: projects.length,
        tasks: tasks.length,
        users: usersData.length,
        completionRate: computedCompletionRate,
        burnoutRadar: analyticsData ? analyticsData.burnoutRadar : null,
        xp: user?.xp || 0
      });

      setRecentTasks(tasks.slice(0, 5));
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const statusColors = {
    'todo': 'badge-todo',
    'in-progress': 'badge-in-progress',
    'review': 'badge-review',
    'done': 'badge-done',
  };

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader"></div>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      {/* Welcome Header */}
      <div className="dashboard-welcome" style={{
        marginBottom: 'var(--space-xl)',
      }}>
        <h1 className="heading-2">
          {getGreeting()}, <span className="text-gradient-gold">{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--space-xs)' }}>
          Here's what's happening in <strong>{user?.tenantName}</strong> today.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="stat-cards">
        <div className="stat-card" onClick={() => navigate('/projects')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: 'var(--accent-muted)', color: 'var(--accent-primary)' }}>
            <HiOutlineFolder />
          </div>
          <div className="stat-value text-accent">{stats.projects}</div>
          <div className="stat-label">Projects</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/tasks')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: 'var(--gold-muted)', color: 'var(--gold-primary)' }}>
            <HiOutlineClipboardList />
          </div>
          <div className="stat-value text-gradient-gold">{stats.tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/tasks')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon" style={{ background: 'rgba(255, 215, 0, 0.1)', color: 'gold' }}>
            <HiOutlineLightningBolt />
          </div>
          <div className="stat-value" style={{ color: 'gold' }}>{stats.xp || user?.xp || 0}</div>
          <div className="stat-label">Gamification XP</div>
        </div>

        {isAdmin && (
          <div className="stat-card" onClick={() => navigate('/admin')} style={{ cursor: 'pointer' }}>
            <div className="stat-icon" style={{ background: 'rgba(255, 105, 180, 0.1)', color: 'var(--neon-pink)' }}>
              <HiOutlineUsers />
            </div>
            <div className="stat-value" style={{ color: 'var(--neon-pink)' }}>{stats.users}</div>
            <div className="stat-label">Members</div>
          </div>
        )}

        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(52, 211, 153, 0.15)', color: 'var(--status-success)' }}>
            <HiOutlineCheckCircle />
          </div>
          <div className="stat-value" style={{ color: 'var(--status-success)' }}>{stats.completionRate}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>

      {isAdmin && stats.burnoutRadar && stats.burnoutRadar.length > 0 && (
        <div className="glass-card fade-in" style={{ marginTop: 'var(--space-xl)', padding: 'var(--space-xl)', animationDelay: '0.1s' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', marginBottom: 'var(--space-lg)' }}>
            <div className="stat-icon" style={{ background: 'rgba(255, 105, 180, 0.1)', color: 'var(--neon-pink)', width: '32px', height: '32px', borderRadius: '50%' }}>
              🚨
            </div>
            <h2 className="heading-3" style={{ margin: 0 }}>Team Burnout Radar</h2>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Team Member</th>
                  <th>Overdue / Total Load</th>
                  <th>Risk Score</th>
                </tr>
              </thead>
              <tbody>
                {stats.burnoutRadar.map((member, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{member.name}</td>
                    <td>
                      <span style={{ color: member.overdue > 0 ? 'var(--status-error)' : 'var(--text-muted)' }}>
                        {member.overdue} overdue
                      </span>
                      <span style={{ color: 'var(--text-muted)', margin: '0 8px' }}>/</span>
                      {member.total} total
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ 
                          flex: 1, 
                          height: '6px', 
                          background: 'var(--border-color)', 
                          borderRadius: '10px',
                          overflow: 'hidden'
                        }}>
                          <div style={{ 
                            height: '100%', 
                            width: `${Math.min(member.score, 100)}%`,
                            background: member.score > 60 ? 'var(--status-error)' : member.score > 30 ? 'var(--status-warning)' : 'var(--status-success)',
                            borderRadius: '10px'
                          }} />
                        </div>
                        <span style={{ 
                          fontWeight: 600, 
                          fontSize: '0.875rem',
                          color: member.score > 60 ? 'var(--status-error)' : member.score > 30 ? 'var(--status-warning)' : 'var(--status-success)'
                        }}>
                          {member.score}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Actions + Recent Tasks + Scoreboard */}
      <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '1fr 1fr 1fr' : '1fr 1fr', gap: 'var(--space-xl)' }}>
        {/* Quick Actions */}
        {isAdmin && (
          <div className="glass-card" style={{ padding: 'var(--space-xl)' }}>
            <h3 className="heading-3" style={{ marginBottom: 'var(--space-lg)' }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              <button
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => navigate('/projects')}
                id="quick-new-project"
              >
                <HiOutlinePlusCircle /> Create New Project
              </button>
              
              <button
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => navigate('/tasks')}
                id="quick-new-task"
              >
                <HiOutlinePlusCircle /> Add New Task
              </button>
              
              <button
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => navigate('/admin')}
                id="quick-manage-team"
              >
                <HiOutlineUsers /> Manage Team
              </button>
              
              <button
                className="btn btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => navigate('/analytics')}
                id="quick-analytics"
              >
                <HiOutlineCheckCircle /> View Analytics
              </button>
            </div>
          </div>
        )}

        {/* Recent Tasks */}
        <div className="glass-card" style={{ padding: 'var(--space-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)' }}>
            <h3 className="heading-3">Recent Tasks</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/tasks')}>
              View all <HiOutlineArrowRight />
            </button>
          </div>

          {recentTasks.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <div className="empty-state-icon">📋</div>
              <h3>No tasks yet</h3>
              <p>Create your first task to get started</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
              {recentTasks.map((task) => (
                <div
                  key={task._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem var(--space-md)',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    transition: 'all var(--transition-fast)',
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate('/tasks')}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{
                      fontSize: '0.9375rem',
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>
                      {task.title}
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {task.projectId?.title || 'No project'}
                    </div>
                  </div>
                  <span className={`badge ${statusColors[task.status] || 'badge-todo'}`}>
                    {task.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Scoreboard / Leaderboard */}
        <div className="glass-card" style={{ padding: 'var(--space-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)' }}>
            <h3 className="heading-3">XP Scoreboard 🏆</h3>
          </div>

          {leaderboard.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <div className="empty-state-icon">🎮</div>
              <h3>No points yet</h3>
              <p>Complete tasks to earn XP</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
              {leaderboard.map((u, index) => (
                <div
                  key={u._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '0.75rem var(--space-md)',
                    borderRadius: 'var(--radius-md)',
                    background: index === 0 ? 'rgba(255, 215, 0, 0.15)' : index === 1 ? 'rgba(192, 192, 192, 0.15)' : index === 2 ? 'rgba(205, 127, 50, 0.15)' : 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? '#cd7f32' : 'var(--accent-primary)',
                    color: 'black',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    fontSize: '0.8rem',
                    flexShrink: 0
                  }}>
                    {index + 1}
                  </div>
                  
                  {u.avatar ? (
                    <img src={u.avatar} alt={u.name} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                      {u.name?.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}>
                      {u.name}
                    </div>
                  </div>
                  
                  <div style={{ 
                    fontWeight: 700, 
                    color: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? '#cd7f32' : 'var(--text-primary)',
                  }}>
                    {u.xp || 0} XP
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          div[style*="grid-template-columns: 1fr 1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 768px) {
          .stat-cards {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          div[style*="grid-template-columns: 1fr 1fr"] {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 480px) {
          .stat-cards {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
