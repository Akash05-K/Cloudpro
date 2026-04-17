import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios'; // Not using custom axios instance to bypass auth interceptor
import {
  HiOutlineFolder,
  HiOutlineClipboardList,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiCheckCircle,
} from 'react-icons/hi';

export default function PublicProjectPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [projectData, setProjectData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPublicProject = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/public/projects/${token}`);
        if (res.data.success) {
          setProjectData(res.data.data);
        } else {
          setError('Invalid or expired project link.');
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setError('Invalid or expired project link.');
        } else {
          setError('Failed to load project details.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchPublicProject();
  }, [token]);

  if (loading) {
    return <div className="loader-container bg-dark"><div className="loader"></div></div>;
  }

  if (error || !projectData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-dark" style={{ background: 'var(--bg-dark)' }}>
        <div className="glass-card" style={{ padding: 'var(--space-2xl)', textAlign: 'center', maxWidth: '400px' }}>
          <div style={{ fontSize: '3rem', marginBottom: 'var(--space-md)' }}>🚫</div>
          <h2 className="heading-3">Link Unavailable</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-lg)' }}>{error}</p>
          <button className="btn btn-primary" onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const { project, tasks } = projectData;
  
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const progress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'var(--bg-dark)', 
      color: 'var(--text-primary)',
      padding: 'var(--space-2xl) var(--space-md)'
    }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        {/* Header Ribbon */}
        <div style={{ 
          background: `linear-gradient(135deg, ${project.color || 'var(--accent-primary)'}22, transparent)`,
          border: `1px solid ${project.color || 'var(--accent-primary)'}44`,
          borderRadius: 'var(--radius-lg)',
          padding: 'var(--space-xl)',
          marginBottom: 'var(--space-xl)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', color: project.color || 'var(--accent-primary)', marginBottom: 'var(--space-sm)' }}>
              <HiOutlineFolder size={20} />
              <span style={{ fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', fontSize: '0.875rem' }}>Client Portal</span>
            </div>
            <h1 className="heading-1" style={{ marginBottom: 'var(--space-sm)' }}>{project.title}</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.125rem', lineHeight: 1.6 }}>{project.description}</p>
          </div>
          
          {/* Abstract background shape */}
          <div style={{
            position: 'absolute',
            right: '-10%',
            top: '-50%',
            width: '300px',
            height: '300px',
            background: `radial-gradient(circle, ${project.color || 'var(--accent-primary)'}33 0%, transparent 70%)`,
            filter: 'blur(20px)',
            zIndex: 0
          }} />
        </div>

        {/* Progress Stats */}
        <div className="dashboard-grid" style={{ marginBottom: 'var(--space-xl)', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <div className="glass-card" style={{ padding: 'var(--space-lg)' }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-xs)', fontSize: '0.875rem' }}>Overall Progress</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-sm)' }}>
              <span className="heading-2" style={{ color: 'var(--text-primary)' }}>{progress}%</span>
            </div>
            <div style={{ 
              height: '4px', 
              background: 'var(--bg-lighter)',
              borderRadius: 'var(--radius-full)',
              marginTop: 'var(--space-md)',
              overflow: 'hidden'
            }}>
              <div style={{ 
                height: '100%', 
                width: `${progress}%`,
                background: project.color || 'var(--accent-primary)',
                transition: 'width 1s ease-out'
              }} />
            </div>
          </div>
          
          <div className="glass-card" style={{ padding: 'var(--space-lg)' }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-xs)', fontSize: '0.875rem' }}>Task Completion</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-sm)' }}>
              <span className="heading-2" style={{ color: 'var(--status-success)' }}>{completedTasks}</span>
              <span style={{ color: 'var(--text-muted)' }}>/ {tasks.length}</span>
            </div>
          </div>
        </div>

        {/* Task List Timeline */}
        <h2 className="heading-3" style={{ marginBottom: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
          <HiOutlineClipboardList /> Master Tasks List
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          {tasks.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-muted)' }}>
              No tasks have been created for this project yet.
            </div>
          ) : (
            tasks.map(task => (
              <div key={task._id} className="glass-card" style={{ 
                padding: 'var(--space-lg)',
                borderLeft: `4px solid ${task.status === 'done' ? 'var(--status-success)' : task.status === 'in-progress' ? 'var(--status-warning)' : 'var(--bg-lighter)'}`,
                opacity: task.status === 'done' ? 0.7 : 1
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-sm)' }}>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: task.status === 'done' ? 'line-through' : 'none' }}>
                    {task.title}
                  </h3>
                  <span className={`status-badge status-${task.status}`}>
                    {task.status.replace('-', ' ')}
                  </span>
                </div>
                
                {task.description && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 'var(--space-md)' }}>
                    {task.description}
                  </p>
                )}

                {/* Subtasks (if any) */}
                {task.subtasks && task.subtasks.length > 0 && (
                  <div style={{ background: 'var(--bg-card)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-md)' }}>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 'var(--space-sm)' }}>
                      Checklist ({task.subtasks.filter(s => s.isCompleted).length}/{task.subtasks.length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' }}>
                      {task.subtasks.map(st => (
                        <div key={st._id || Math.random().toString(36)} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: st.isCompleted ? 'var(--text-muted)' : 'var(--text-secondary)' }}>
                          {st.isCompleted ? <HiCheckCircle color="var(--status-success)" /> : <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid var(--border-color)' }} />}
                          <span style={{ textDecoration: st.isCompleted ? 'line-through' : 'none' }}>{st.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-lg)', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  {task.dueDate && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: new Date(task.dueDate) < new Date() && task.status !== 'done' ? 'var(--status-error)' : 'inherit' }}>
                      <HiOutlineClock />
                      Due: {new Date(task.dueDate).toLocaleDateString()}
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ 
                      width: '8px', height: '8px', borderRadius: '50%', 
                      background: task.priority === 'urgent' || task.priority === 'high' ? 'var(--status-error)' : task.priority === 'medium' ? 'var(--status-warning)' : 'var(--status-success)' 
                    }} />
                    {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}