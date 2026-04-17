import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineX,
  HiOutlineEye,
  HiOutlineEyeOff,
} from 'react-icons/hi';

/**
 * AdminPage (Admin Only)
 * Team management: view all tenant users, add new members.
 */
export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.data || []);
      
      const meRes = await api.get('/auth/me');
      if (meRes.data.data?.tenantId?.webhookUrl) {
         setWebhookUrl(meRes.data.data.tenantId.webhookUrl);
      }
    } catch (err) {
      toast.error('Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateWebhook = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/tenant', { webhookUrl });
      toast.success('Webhook configured successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update webhook');
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/users', form);
      setUsers((prev) => [res.data.data, ...prev]);
      setShowModal(false);
      setForm({ name: '', email: '', password: '', role: 'user' });
      toast.success('Team member added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add user');
    }
  };

  if (loading) {
    return <div className="loader-container"><div className="loader"></div></div>;
  }

  return (
    <div className="animate-fadeIn">
      <div className="page-header">
        <h1>Team Management</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} id="add-user-btn">
          <HiOutlinePlus /> Add Member
        </button>
      </div>

      {/* Team stats */}
      <div className="stat-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 'var(--space-2xl)' }}>
        <div className="stat-card">
          <div className="stat-value text-accent">{users.length}</div>
          <div className="stat-label">Total Members</div>
        </div>
        <div className="stat-card">
          <div className="stat-value text-gradient-gold">{users.filter(u => u.role === 'admin').length}</div>
          <div className="stat-label">Admins</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: '#a855f7' }}>{users.filter(u => u.role === 'user').length}</div>
          <div className="stat-label">Users</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-xl)', marginBottom: 'var(--space-2xl)' }}>
        {/* Third Party Integrations Widget */}
        <div className="glass-card" style={{ flex: 1, padding: 'var(--space-xl)' }}>
          <h2 className="heading-3" style={{ marginBottom: 'var(--space-sm)' }}>Third-Party Integrations</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)' }}>
            Connect CloudPro to Slack or Microsoft Teams to receive real-time webhook alerts when tasks are created or updated.
          </p>
          <form onSubmit={handleUpdateWebhook} style={{ display: 'flex', gap: 'var(--space-md)' }}>
            <input
              type="url"
              className="form-input"
              style={{ flex: 1 }}
              placeholder="https://hooks.slack.com/services/..."
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary">
              Save Webhook
            </button>
          </form>
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                    <div style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: 'var(--radius-full)',
                      background: u.role === 'admin' ? 'var(--gradient-gold)' : 'var(--gradient-accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-inverse)',
                      fontWeight: 700,
                      fontSize: '0.8125rem',
                      flexShrink: 0,
                    }}>
                      {u.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span style={{ fontWeight: 500 }}>{u.name}</span>
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                <td>
                  <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                    {u.role}
                  </span>
                </td>
                <td style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  {new Date(u.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Team Member</h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setShowModal(false)}>
                <HiOutlineX size={20} />
              </button>
            </div>
            <form onSubmit={handleAddUser}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="John Doe"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    id="user-name-input"
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    placeholder="john@company.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                    id="user-email-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Min 6 characters"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                      minLength={6}
                      id="user-password-input"
                      style={{ paddingRight: '2.5rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        transition: 'color var(--transition-fast)',
                      }}
                      onMouseEnter={(e) => e.target.style.color = 'var(--accent-primary)'}
                      onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <HiOutlineEyeOff size={18} /> : <HiOutlineEye size={18} />}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    id="user-role-select"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" id="user-submit-btn">Add Member</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
