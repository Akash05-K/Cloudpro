import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineSearch,
  HiOutlineX,
  HiOutlineLink,
} from 'react-icons/hi';

/**
 * ProjectsPage
 * Full CRUD for tenant-scoped projects.
 * Admin can create/edit/delete. Users can only view.
 */
export default function ProjectsPage() {
  const { isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Form state
  const [form, setForm] = useState({ title: '', description: '', color: '#2dd4bf', status: 'active' });

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data.data || []);
    } catch (err) {
      toast.error('Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingProject(null);
    setForm({ title: '', description: '', color: '#2dd4bf', status: 'active' });
    setShowModal(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setForm({
      title: project.title,
      description: project.description || '',
      color: project.color || '#2dd4bf',
      status: project.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingProject) {
        const res = await api.put(`/projects/${editingProject._id}`, form);
        setProjects((prev) =>
          prev.map((p) => (p._id === editingProject._id ? { ...p, ...res.data.data } : p))
        );
        toast.success('Project updated');
      } else {
        const res = await api.post('/projects', form);
        setProjects((prev) => [res.data.data, ...prev]);
        toast.success('Project created');
      }
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleGenerateMagicLink = async (projectId) => {
    try {
      const res = await api.post(`/projects/${projectId}/magic-link`);
      if (res.data.success) {
        if (res.data.data.url) {
          navigator.clipboard.writeText(res.data.data.url);
          toast.success('Magic link copied to clipboard!');
        } else {
          toast.info('Magic link disabled.');
        }
        fetchProjects(); // Refresh to ensure UI shows correct status
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate magic link');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project and all its tasks? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p._id !== id));
      toast.success('Project deleted');
    } catch (err) {
      toast.error('Failed to delete project');
    }
  };

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const projectColors = ['#2dd4bf', '#14b8a6', '#d4a843', '#f5c542', '#60a5fa', '#a855f7', '#f87171', '#34d399'];

  if (loading) {
    return <div className="loader-container"><div className="loader"></div></div>;
  }

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="page-header">
        <h1>Projects</h1>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openCreateModal} id="create-project-btn">
            <HiOutlinePlus /> New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-input">
          <HiOutlineSearch className="search-icon" />
          <input
            type="text"
            className="form-input"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            id="project-search"
          />
        </div>
        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          id="project-status-filter"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Project Cards */}
      {filteredProjects.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📁</div>
          <h3>No projects found</h3>
          <p>{isAdmin ? 'Create your first project to get started' : 'No projects available yet'}</p>
        </div>
      ) : (
        <div className="cards-grid">
          {filteredProjects.map((project) => (
            <div
              key={project._id}
              className="glass-card"
              style={{
                padding: 'var(--space-xl)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Color accent bar */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '3px',
                background: project.color || '#2dd4bf',
              }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.125rem',
                    fontWeight: 600,
                    marginBottom: 'var(--space-xs)',
                  }}>
                    {project.title}
                  </h3>
                  <p style={{
                    color: 'var(--text-secondary)',
                    fontSize: '0.875rem',
                    lineHeight: 1.5,
                    marginBottom: 'var(--space-md)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}>
                    {project.description || 'No description'}
                  </p>
                </div>

                {isAdmin && (
                  <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                    <button
                      className="btn btn-icon btn-ghost"
                      onClick={() => handleGenerateMagicLink(project._id)}
                      title={project.isPublic ? 'Disable Client Link' : 'Generate Public Link'}
                      style={{ color: project.isPublic ? 'var(--neon-pink)' : 'var(--text-muted)' }}
                    >
                      <HiOutlineLink size={16} />
                    </button>
                    <button
                      className="btn btn-icon btn-ghost"
                      onClick={() => openEditModal(project)}
                      title="Edit project"
                    >
                      <HiOutlinePencil size={16} />
                    </button>
                    <button
                      className="btn btn-icon btn-ghost"
                      onClick={() => handleDelete(project._id)}
                      title="Delete project"
                      style={{ color: 'var(--status-error)' }}
                    >
                      <HiOutlineTrash size={16} />
                    </button>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-lg)',
                paddingTop: 'var(--space-md)',
                borderTop: '1px solid var(--border-color)',
              }}>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{project.taskCount || 0}</strong> tasks
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--status-success)' }}>{project.completedCount || 0}</strong> done
                </div>
                <span className={`badge badge-${project.status === 'active' ? 'todo' : project.status === 'completed' ? 'done' : 'review'}`} style={{ marginLeft: 'auto' }}>
                  {project.status}
                </span>
              </div>

              {/* Progress bar */}
              {project.taskCount > 0 && (
                <div style={{
                  marginTop: 'var(--space-md)',
                  height: '4px',
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-full)',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    width: `${Math.round(((project.completedCount || 0) / project.taskCount) * 100)}%`,
                    height: '100%',
                    background: project.color || 'var(--accent-primary)',
                    borderRadius: 'var(--radius-full)',
                    transition: 'width 0.5s ease',
                  }} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setShowModal(false)}>
                <HiOutlineX size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project Title</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="My Awesome Project"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                    id="project-title-input"
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    placeholder="What is this project about?"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    id="project-desc-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
                    {projectColors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setForm({ ...form, color: c })}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: 'var(--radius-full)',
                          background: c,
                          border: form.color === c ? '3px solid var(--text-primary)' : '3px solid transparent',
                          cursor: 'pointer',
                          transition: 'all var(--transition-fast)',
                        }}
                      />
                    ))}
                  </div>
                </div>
                {editingProject && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" id="project-submit-btn">
                  {editingProject ? 'Update' : 'Create'} Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
