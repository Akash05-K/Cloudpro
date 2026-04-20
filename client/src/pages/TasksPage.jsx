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
  HiOutlineUpload,
  HiOutlinePaperClip,
} from 'react-icons/hi';

/**
 * TasksPage
 * Full CRUD for tenant-scoped tasks with filtering, assignment, and file upload.
 */
export default function TasksPage() {
  const { user, isAdmin } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');

  // Form state
  const [form, setForm] = useState({
    title: '', description: '', projectId: '', status: 'todo',
    priority: 'medium', assignedTo: '', dueDate: '', subtasks: [],
  });
  const [uploading, setUploading] = useState(false);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/projects'),
      ]);
      setTasks(tasksRes.data.data || []);
      setProjects(projectsRes.data.data || []);

      // Fetch users for assignment (admin only)
      if (isAdmin) {
        try {
          const usersRes = await api.get('/auth/users');
          setUsers(usersRes.data.data || []);
        } catch (e) {}
      }
    } catch (err) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({
      title: '', description: '',
      projectId: projects[0]?._id || '',
      status: 'todo', priority: 'medium',
      assignedTo: '', dueDate: '', subtasks: [], bounty: 0,
    });
    setNewComment('');
    setShowModal(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      projectId: task.projectId?._id || task.projectId || '',
      status: task.status,
      priority: task.priority,
      assignedTo: task.assignedTo?._id || task.assignedTo || '',
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      subtasks: task.subtasks || [],
      bounty: task.bounty || 0,
    });
    setNewComment('');
    setShowModal(true);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await api.post(`/tasks/${editingTask._id}/comments`, { text: newComment });
      setTasks((prev) => prev.map((t) => (t._id === editingTask._id ? res.data.data : t)));
      setEditingTask(res.data.data);
      setNewComment('');
      toast.success('Comment added');
    } catch (err) {
      toast.error('Failed to add comment');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (!payload.assignedTo) delete payload.assignedTo;
      if (!payload.dueDate) delete payload.dueDate;

      if (editingTask) {
        const res = await api.put(`/tasks/${editingTask._id}`, payload);
        setTasks((prev) => prev.map((t) => (t._id === editingTask._id ? res.data.data : t)));
        toast.success('Task updated');
      } else {
        const res = await api.post('/tasks', payload);
        setTasks((prev) => [res.data.data, ...prev]);
        toast.success('Task created');
      }
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.data : t)));
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      toast.success('Task deleted');
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  const handleFileUpload = async (e, taskId) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const { url, publicId, originalName } = uploadRes.data.data;
      const res = await api.put(`/tasks/${taskId}`, {
        attachmentUrl: url,
        attachmentPublicId: publicId,
        attachmentOriginalName: originalName,
      });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.data : t)));
      if (editingTask && editingTask._id === taskId) {
        setEditingTask({ ...editingTask, attachmentUrl: url, attachmentOriginalName: originalName });
      }
      toast.success('File attached');
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchesProject = projectFilter === 'all' || (t.projectId?._id || t.projectId) === projectFilter;
    return matchesSearch && matchesStatus && matchesPriority && matchesProject;
  });

  const statusOptions = ['todo', 'in-progress', 'review', 'done'];
  const priorityOptions = ['low', 'medium', 'high', 'urgent'];

  const statusBadgeClass = {
    'todo': 'badge-todo',
    'in-progress': 'badge-in-progress',
    'review': 'badge-review',
    'done': 'badge-done',
  };

  const priorityBadgeClass = {
    'low': 'badge-low',
    'medium': 'badge-medium',
    'high': 'badge-high',
    'urgent': 'badge-urgent',
  };

  if (loading) {
    return <div className="loader-container"><div className="loader"></div></div>;
  }

  return (
    <div className="animate-fadeIn">
      <div className="page-header">
        <h1>Tasks</h1>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openCreateModal} id="create-task-btn">
            <HiOutlinePlus /> New Task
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
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            id="task-search"
          />
        </div>
        <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} id="task-status-filter">
          <option value="all">All Status</option>
          {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} id="task-priority-filter">
          <option value="all">All Priority</option>
          {priorityOptions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="form-select" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} id="task-project-filter">
          <option value="all">All Projects</option>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
        </select>
      </div>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h3>No tasks found</h3>
          <p>Create a new task or adjust your filters</p>
        </div>
      ) : (
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Project</th>
                <th>Status</th>
                <th>Bounty / Priority</th>
                <th>Assigned</th>
                <th>Due Date</th>
                {isAdmin && <th style={{ width: '100px' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task) => (
                <tr 
                  key={task._id} 
                  onClick={() => openEditModal(task)}
                  style={{ cursor: 'pointer' }}
                  className="zoom-hover"
                >
                  <td>
                    <div style={{ fontWeight: 500 }}>{task.title}</div>
                    {task.attachmentUrl && (
                      <a
                        href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/upload/download?url=${encodeURIComponent(task.attachmentUrl)}&filename=${encodeURIComponent(task.attachmentOriginalName || 'attachment')}`}
                        onClick={async (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          try {
                            const response = await api.get(`/upload/download?url=${encodeURIComponent(task.attachmentUrl)}&filename=${encodeURIComponent(task.attachmentOriginalName || 'attachment')}`, {
                              responseType: 'blob',
                            });
                            const blob = new Blob([response.data]);
                            const downloadUrl = window.URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = downloadUrl;
                            link.download = task.attachmentOriginalName || 'attachment';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            window.URL.revokeObjectURL(downloadUrl);
                            toast.success('Download started');
                          } catch (err) {
                            toast.error('Download failed');
                          }
                        }}
                        style={{
                          fontSize: '0.75rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          marginTop: '4px',
                          color: 'var(--accent-primary)',
                          cursor: 'pointer',
                        }}
                      >
                        <HiOutlinePaperClip /> Download Attachment
                      </a>
                    )}
                  </td>
                  <td>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.875rem',
                    }}>
                      <span style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: task.projectId?.color || 'var(--accent-primary)',
                        flexShrink: 0,
                      }} />
                      {task.projectId?.title || '—'}
                    </span>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select
                      className={`badge ${statusBadgeClass[task.status]}`}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      style={{
                        cursor: 'pointer',
                        border: 'none',
                        outline: 'none',
                        appearance: 'none',
                        WebkitAppearance: 'none',
                        paddingRight: '0.625rem',
                      }}
                    >
                      {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {task.bounty > 0 && (
                        <span className="badge" style={{ backgroundColor: 'rgba(255,215,0,0.1)', color: 'gold', width: 'fit-content' }}>
                          🏆 {task.bounty} XP
                        </span>
                      )}
                      <span className={`badge ${priorityBadgeClass[task.priority]}`} style={{ width: 'fit-content' }}>
                        {task.priority || 'medium'}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {task.assignedTo?.name || '—'}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: '2px' }}>
                        <button className="btn btn-icon btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEditModal(task); }} title="Edit">
                          <HiOutlinePencil size={15} />
                        </button>
                        {/* File upload */}
                        <label className="btn btn-icon btn-ghost btn-sm" title="Attach file" style={{ cursor: 'pointer' }}>
                          <HiOutlineUpload size={15} />
                          <input
                            type="file"
                            style={{ display: 'none' }}
                            onChange={(e) => handleFileUpload(e, task._id)}
                            onClick={(e) => e.stopPropagation()}
                            accept="image/*,.pdf,.doc,.docx"
                          />
                        </label>
                        <button
                          className="btn btn-icon btn-ghost btn-sm"
                          onClick={(e) => { e.stopPropagation(); handleDelete(task._id); }}
                          title="Delete"
                          style={{ color: 'var(--status-error)' }}
                        >
                          <HiOutlineTrash size={15} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Upload indicator */}
      {uploading && (
        <div style={{
          position: 'fixed', bottom: '24px', right: '24px',
          background: 'var(--bg-card)', padding: 'var(--space-md) var(--space-lg)',
          borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)',
          display: 'flex', alignItems: 'center', gap: 'var(--space-sm)',
          boxShadow: 'var(--shadow-lg)',
        }}>
          <div className="loader loader-sm"></div>
          <span style={{ fontSize: '0.875rem' }}>Uploading file...</span>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setShowModal(false)}>
                <HiOutlineX size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  {isAdmin ? (
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Task title"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                      id="task-title-input"
                      autoFocus
                    />
                  ) : (
                    <div style={{ fontWeight: '500', fontSize: '1.2rem', padding: '0.25rem 0', color: 'var(--text-primary)' }}>
                      {form.title}
                    </div>
                  )}
                </div>
                
                {isAdmin && (
                  <div className="form-group">
                    <label className="form-label" style={{ color: 'gold' }}>XP Bounty 🏆</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="e.g. 50"
                      min="0"
                      value={form.bounty}
                      onChange={(e) => setForm({ ...form, bounty: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                )}
                
                {isAdmin && (
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      placeholder="Describe the task..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      id="task-desc-input"
                    />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select
                    className="form-select"
                    value={form.projectId}
                    onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                    required
                    disabled={!isAdmin}
                    id="task-project-select"
                  >
                    <option value="">Select project</option>
                    {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '1fr 1fr' : '1fr', gap: 'var(--space-md)' }}>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  {isAdmin && (
                    <div className="form-group">
                      <label className="form-label">Priority</label>
                      <select
                        className="form-select"
                        value={form.priority}
                        onChange={(e) => setForm({ ...form, priority: e.target.value })}
                      >
                        {priorityOptions.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                {isAdmin && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
                    <div className="form-group">
                      <label className="form-label">Assigned To</label>
                      <select
                        className="form-select"
                        value={form.assignedTo}
                        onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                      >
                        <option value="">Unassigned</option>
                        {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Due Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={form.dueDate}
                        onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {editingTask && (
                  <div className="form-group">
                    <label className="form-label">Task Attachment (Upload new file)</label>
                    <input 
                      type="file" 
                      className="form-input" 
                      onChange={(e) => handleFileUpload(e, editingTask._id)}
                      accept="image/*,.pdf,.doc,.docx"
                    />
                    {editingTask.attachmentUrl && (
                      <p style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>
                        Current file: <a href={editingTask.attachmentUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>{editingTask.attachmentOriginalName || 'Download'}</a>
                      </p>
                    )}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Checklists & Subtasks</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {form.subtasks && form.subtasks.map((st, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          type="checkbox"
                          checked={st.isCompleted}
                          onChange={(e) => {
                            const newSt = [...form.subtasks];
                            newSt[i].isCompleted = e.target.checked;
                            setForm({ ...form, subtasks: newSt });
                          }}
                          style={{ transform: 'scale(1.2)' }}
                        />
                        <input
                          type="text"
                          className="form-input"
                          style={{ flex: 1, padding: '6px 12px', fontSize: '0.875rem' }}
                          value={st.title}
                          placeholder="Subtask title"
                          required
                          disabled={!isAdmin}
                          onChange={(e) => {
                            const newSt = [...form.subtasks];
                            newSt[i].title = e.target.value;
                            setForm({ ...form, subtasks: newSt });
                          }}
                        />
                        {isAdmin && (
                          <button type="button" className="btn btn-icon btn-ghost btn-sm" onClick={() => {
                            const newSt = form.subtasks.filter((_, idx) => idx !== i);
                            setForm({ ...form, subtasks: newSt });
                          }}>
                            <HiOutlineX />
                          </button>
                        )}
                      </div>
                    ))}
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ alignSelf: 'flex-start' }}
                        onClick={() => setForm({ ...form, subtasks: [...(form.subtasks || []), { title: '', isCompleted: false }] })}
                      >
                        <HiOutlinePlus /> Add Subtask
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" id="task-submit-btn">
                  {editingTask ? 'Update' : 'Create'} Task
                </button>
              </div>
            </form>

            {/* Task Comments Section */}
            {editingTask && (
              <div style={{ borderTop: '1px solid var(--border-color)', padding: 'var(--space-lg)' }}>
                <h3 className="heading-3" style={{ marginBottom: 'var(--space-md)' }}>Comments ({editingTask.comments?.length || 0})</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', marginBottom: 'var(--space-md)', maxHeight: '300px', overflowY: 'auto' }}>
                  {editingTask.comments && editingTask.comments.length > 0 ? (
                    editingTask.comments.map((comment, i) => (
                      <div key={i} style={{ background: 'var(--bg-body)', padding: 'var(--space-sm) var(--space-md)', borderRadius: 'var(--radius-md)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontWeight: '500', fontSize: '0.85rem' }}>{comment.user?.name || 'Unknown User'}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            {new Date(comment.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.85rem' }}>{comment.text}</p>
                      </div>
                    ))
                  ) : (
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No comments yet.</p>
                  )}
                </div>
                
                <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ flex: 1 }}
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddComment(e);
                      }
                    }}
                  />
                  <button type="button" className="btn btn-primary" onClick={handleAddComment}>
                    Post
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
