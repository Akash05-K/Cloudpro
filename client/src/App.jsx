import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/ProjectsPage';
import TasksPage from './pages/TasksPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminPage from './pages/AdminPage';
import PublicProjectPage from './pages/PublicProjectPage';
import NotFoundPage from './pages/NotFoundPage';

/**
 * ProtectedRoute
 * Redirects to login if user is not authenticated.
 * Shows loader while auth state is being determined.
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="loader-container" style={{ height: '100vh' }}>
        <div className="loader"></div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

/**
 * AdminRoute
 * Restricts access to admin-only pages.
 * Redirects non-admin users to dashboard.
 */
function AdminRoute({ children }) {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="loader-container" style={{ height: '100vh' }}>
        <div className="loader"></div>
      </div>
    );
  }

  return isAdmin ? children : <Navigate to="/dashboard" replace />;
}

/**
 * PublicRoute
 * Redirects to dashboard if user is already authenticated.
 */
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="loader-container" style={{ height: '100vh' }}>
        <div className="loader"></div>
      </div>
    );
  }

  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

/**
 * Main App Component
 * Sets up routing, auth provider, and toast notifications.
 */
function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
      <Route path="/p/:token" element={<PublicProjectPage />} />

      {/* Protected Routes (wrapped in Layout) */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route
          path="/analytics"
          element={<AdminRoute><AnalyticsPage /></AdminRoute>}
        />
        <Route
          path="/admin"
          element={<AdminRoute><AdminPage /></AdminRoute>}
        />
      </Route>

      {/* Redirects & 404 */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#161d45',
              color: '#f0f0f5',
              border: '1px solid rgba(45, 212, 191, 0.12)',
              borderRadius: '10px',
              fontSize: '0.875rem',
            },
            success: {
              iconTheme: {
                primary: '#2dd4bf',
                secondary: '#0a0e27',
              },
            },
            error: {
              iconTheme: {
                primary: '#f87171',
                secondary: '#0a0e27',
              },
            },
          }}
        />
      </AuthProvider>
    </Router>
  );
}
