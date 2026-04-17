import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

/**
 * AnalyticsPage (Admin Only)
 * Displays tenant-scoped analytics with Recharts visualizations.
 */
export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await api.get('/analytics');
      setData(res.data.data);
    } catch (err) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  // Chart colors matching design system
  const COLORS = ['#60a5fa', '#fbbf24', '#a855f7', '#34d399'];
  const PRIORITY_COLORS = ['#34d399', '#60a5fa', '#fbbf24', '#f87171'];

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        padding: '0.75rem 1rem',
        boxShadow: 'var(--shadow-md)',
      }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', marginBottom: '4px' }}>
          {label}
        </p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontSize: '0.875rem', fontWeight: 600 }}>
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    );
  };

  if (loading) {
    return <div className="loader-container"><div className="loader"></div></div>;
  }

  if (!data) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📊</div>
        <h3>No analytics data</h3>
        <p>Start creating projects and tasks to see analytics</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      <div className="page-header">
        <h1>Analytics</h1>
      </div>

      {/* Summary Stats */}
      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-value text-accent">{data.summary.projects}</div>
          <div className="stat-label">Total Projects</div>
        </div>
        <div className="stat-card">
          <div className="stat-value text-gradient-gold">{data.summary.tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: '#a855f7' }}>{data.summary.users}</div>
          <div className="stat-label">Team Members</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--status-success)' }}>{data.summary.completionRate}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Task Status Distribution (Pie) */}
        <div className="chart-card">
          <h3>Task Status Distribution</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data.statusDistribution}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={4}
                dataKey="value"
                nameKey="name"
              >
                {data.statusDistribution.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="bottom"
                formatter={(value) => <span style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Priority Distribution (Bar) */}
        <div className="chart-card">
          <h3>Task Priority Breakdown</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.priorityDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {data.priorityDistribution.map((_, i) => (
                  <Cell key={i} fill={PRIORITY_COLORS[i % PRIORITY_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Tasks Over Time (Line) */}
        <div className="chart-card">
          <h3>Tasks Created (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data.tasksOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis
                dataKey="_id"
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                tickFormatter={(v) => v?.slice(5) || ''}
              />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="count"
                name="Tasks"
                stroke="var(--accent-primary)"
                strokeWidth={2}
                dot={{ fill: 'var(--accent-primary)', r: 4 }}
                activeDot={{ r: 6, fill: 'var(--gold-primary)' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Project Stats (Bar) */}
        <div className="chart-card">
          <h3>Project Progress</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.projectStats} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="title"
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                width={100}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value) => <span style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>{value}</span>}
              />
              <Bar dataKey="totalTasks" name="Total" fill="var(--accent-muted)" radius={[0, 4, 4, 0]} />
              <Bar dataKey="completedTasks" name="Done" fill="var(--accent-primary)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
