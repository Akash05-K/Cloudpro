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
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  
  // Project Details Modal State
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectTasks, setProjectTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [showQuickTaskForm, setShowQuickTaskForm] = useState(false);
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [newMemberId, setNewMemberId] = useState('');
  const [quickTaskForm, setQuickTaskForm] = useState({ title: '', assignedTo: '', status: 'todo', priority: 'medium', dueDate: '' });
  const [quickTaskFile, setQuickTaskFile] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const priorityOptions = ['low', 'medium', 'high', 'urgent'];

  // Form state
  const [form, setForm] = useState({ title: '', description: '', color: '#2dd4bf', status: 'active' });

  useEffect(() => {
    fetchProjects();
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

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

  const openDetailsModal = async (project) => {
    setSelectedProject(project);
    setShowDetailsModal(true);
    setLoadingTasks(true);
    setShowQuickTaskForm(false);
    setShowAddMemberForm(false);
    setNewMemberId('');
    setQuickTaskForm({ title: '', assignedTo: '', status: 'todo', priority: 'medium', dueDate: '' });
    setQuickTaskFile(null);
    try {
      const res = await api.get(`/tasks?projectId=${project._id}`);
      setProjectTasks(res.data.data || []);
    } catch (err) {
      toast.error('Failed to fetch project tasks');
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleAddMemberSubmit = async (e) => {
    e.preventDefault();
    if (!newMemberId) return;

    try {
      // we get current members
      const currentMemberIds = selectedProject.members?.map(m => m._id) || [];
      if (currentMemberIds.includes(newMemberId)) {
         toast.error('User is already a member');
         return;
      }
      
      const payload = {
        title: selectedProject.title,
        description: selectedProject.description,
        status: selectedProject.status,
        color: selectedProject.color,
        addMember: newMemberId
      };

      const res = await api.put(`/projects/${selectedProject._id}`, payload);
      const updatedProject = res.data.data;
      
      // Update local state to reflect new member (need full member objects, let's just refetch)
      fetchProjects();
      
      // Quick update modal UI by pulling member data from users list
      const addedUser = users.find(u => u._id === newMemberId);
      if (addedUser) {
         setSelectedProject({
             ...selectedProject,
             members: [...(selectedProject.members || []), addedUser]
         });
      }

      toast.success('Member added successfully');
      setNewMemberId('');
      setShowAddMemberForm(false);
    } catch (err) {
      toast.error('Failed to add member');
    }
  };

  const handleQuickTaskSubmit = async (e) => {
    e.preventDefault();
    if (!quickTaskForm.title.trim()) return;
    
    try {
      const payload = {
        ...quickTaskForm,
        projectId: selectedProject._id,
      };
      if (!payload.assignedTo) delete payload.assignedTo;
      if (!payload.dueDate) delete payload.dueDate;

      const res = await api.post('/tasks', payload);
      let newTask = res.data.data;

      if (quickTaskFile) {
        const formData = new FormData();
        formData.append('file', quickTaskFile);
        const uploadRes = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        const { url, publicId, originalName } = uploadRes.data.data;
        const updateRes = await api.put(`/tasks/${newTask._id}`, {
          attachmentUrl: url,
          attachmentPublicId: publicId,
          attachmentOriginalName: originalName,
        });
        newTask = updateRes.data.data;
      }

      setProjectTasks([newTask, ...projectTasks]);
      
      // Update local projects state to refresh task count
      setProjects(prev => prev.map(p => {
        if (p._id === selectedProject._id) {
          return { ...p, taskCount: (p.taskCount || 0) + 1 };
        }
        return p;
      }));

      // Re-fetch project to update members if assigned to someone new
      fetchProjects();

      toast.success('Task added to project');
      setQuickTaskForm({ title: '', assignedTo: '', status: 'todo', priority: 'medium', dueDate: '' });
      setQuickTaskFile(null);
      setShowQuickTaskForm(false);
    } catch (err) {
      toast.error('Failed to add task');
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
              className="glass-card zoom-hover"
              onClick={() => openDetailsModal(project)}
              style={{
                padding: 'var(--space-xl)',
                position: 'relative',
                overflow: 'hidden',
                cursor: 'pointer',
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
                  <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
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

              {/* Members Display */}
              {!isAdmin && project.members && (
                <div style={{
                  marginTop: 'var(--space-md)',
                  paddingTop: 'var(--space-sm)',
                  borderTop: '1px dashed var(--border-color)',
                  fontSize: '0.875rem'
                }}>
                  <div style={{ marginBottom: 'var(--space-xs)', color: 'var(--text-secondary)' }}>
                    <strong>{project.members.length}</strong> {project.members.length === 1 ? 'member' : 'members'} in this project:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {project.members.map(member => (
                      <div key={member._id} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--bg-secondary)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem' }}>
                        {member.avatar ? (
                          <img src={member.avatar} alt={member.name} style={{ width: '16px', height: '16px', borderRadius: '50%' }} />
                        ) : (
                          <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: 'var(--accent-primary)', color: 'black', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span>{member.name}</span>
                      </div>
                    ))}
                  </div>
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
      {/* Project Details Modal (Admin Only) */}
      {showDetailsModal && selectedProject && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content" style={{ maxWidth: '800px', width: '90%' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                  <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', background: selectedProject.color }}></span>
                  {selectedProject.title}
                </h2>
                <span className={`badge badge-${selectedProject.status === 'active' ? 'todo' : selectedProject.status === 'completed' ? 'done' : 'review'}`} style={{ marginTop: 'var(--space-xs)' }}>
                  {selectedProject.status.toUpperCase()}
                </span>
              </div>
              <button className="btn btn-icon btn-ghost" onClick={() => setShowDetailsModal(false)}>
                <HiOutlineX size={20} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-xl)' }}>
              
              {/* Description Section */}
              {selectedProject.description && (
                <div>
                  <h4 style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)' }}>Project Description</h4>
                  <p style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)' }}>
                    {selectedProject.description}
                  </p>
                </div>
              )}

              {/* Members Section */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-sm)' }}>
                  <h4 style={{ color: 'var(--text-secondary)' }}>Members ({selectedProject.members?.length || 0})</h4>
                  {isAdmin && (
                    <button className="btn btn-primary btn-sm" onClick={() => setShowAddMemberForm(!showAddMemberForm)}>
                      {showAddMemberForm ? 'Cancel' : 'Add Member'}
                    </button>
                  )}
                </div>
                
                {/* Add Member Form */}
                {isAdmin && showAddMemberForm && (
                  <form onSubmit={handleAddMemberSubmit} style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-md)', display: 'flex', gap: 'var(--space-md)' }}>
                    <select
                      className="form-select"
                      style={{ flex: 1 }}
                      value={newMemberId}
                      onChange={(e) => setNewMemberId(e.target.value)}
                      required
                    >
                      <option value="">Select a user to add...</option>
                      {users.filter(u => !selectedProject.members?.some(m => m._id === u._id)).map(u => (
                        <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-primary btn-sm">Add to Project</button>
                  </form>
                )}

                {selectedProject.members && selectedProject.members.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                    {selectedProject.members.map(member => (
                      <div key={member._id} className="glass-card" style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px', flex: '0 1 auto' }}>
                        {member.avatar ? (
                          <img src={member.avatar} alt={member.name} style={{ width: '24px', height: '24px', borderRadius: '50%' }} />
                        ) : (
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--accent-primary)', color: 'black', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>{member.name}</p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{member.role}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No members assigned yet.</p>
                )}
              </div>

              {/* Task Section */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 'var(--space-xl)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
                  <h4 style={{ color: 'var(--text-secondary)' }}>Tasks ({projectTasks.length})</h4>
                  {isAdmin && (
                    <button className="btn btn-primary btn-sm" onClick={() => setShowQuickTaskForm(!showQuickTaskForm)}>
                      {showQuickTaskForm ? 'Cancel' : 'Add Task & Assign Member'}
                    </button>
                  )}
                </div>

                {/* Quick Add Task Form */}
                {isAdmin && showQuickTaskForm && (
                  <form onSubmit={handleQuickTaskSubmit} style={{ background: 'var(--bg-secondary)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-md)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
                      <div className="form-group">
                        <label className="form-label">Task Title <span style={{color: 'var(--status-error)'}}>*</span></label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Design homepage layout"
                          required
                          value={quickTaskForm.title}
                          onChange={(e) => setQuickTaskForm({...quickTaskForm, title: e.target.value})}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Assign To</label>
                        <select
                          className="form-select"
                          value={quickTaskForm.assignedTo}
                          onChange={(e) => setQuickTaskForm({...quickTaskForm, assignedTo: e.target.value})}
                        >
                          <option value="">Unassigned</option>
                          {selectedProject.members && selectedProject.members.map(m => (
                            <option key={m._id} value={m._id}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Due Date</label>
                        <input
                          type="date"
                          className="form-input"
                          value={quickTaskForm.dueDate}
                          onChange={(e) => setQuickTaskForm({...quickTaskForm, dueDate: e.target.value})}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Priority</label>
                        <select
                          className="form-select"
                          value={quickTaskForm.priority}
                          onChange={(e) => setQuickTaskForm({...quickTaskForm, priority: e.target.value})}
                        >
                          {priorityOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                      </div>
                      <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                        <label className="form-label">Document Upload</label>
                        <input
                          type="file"
                          className="form-input"
                          onChange={(e) => setQuickTaskFile(e.target.files[0])}
                        />
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Optional file attachment</p>
                      </div>
                    </div>
                    <div className="form-group" style={{ marginTop: 'var(--space-md)' }}>
                      <button type="submit" className="btn btn-primary btn-sm">Create Task</button>
                    </div>
                  </form>
                )}

                {/* Tasks List */}
                {loadingTasks ? (
                  <div style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>Loading tasks...</div>
                ) : projectTasks.length === 0 ? (
                  <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
                    <p>No tasks created in this project.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto', paddingRight: '8px' }}>
                    {projectTasks.map(task => (
                      <div key={task._id} className="glass-card" style={{ padding: '12px var(--space-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h5 style={{ fontSize: '0.9rem', marginBottom: '4px' }}>{task.title}</h5>
                          <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            <span>Assigned to: <strong style={{ color: 'var(--text-primary)' }}>{task.assignedTo?.name || 'Unassigned'}</strong></span>
                            <span>Created: {new Date(task.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        <span className={`badge badge-${task.status === 'todo' ? 'todo' : task.status === 'done' ? 'done' : 'in-progress'}`}>
                          {task.status.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
