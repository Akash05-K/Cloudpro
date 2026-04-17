import { Link } from 'react-router-dom';

/**
 * NotFoundPage - 404 page with starry background effect
 */
export default function NotFoundPage() {
  return (
    <div className="auth-page" style={{ textAlign: 'center' }}>
      <div className="auth-container animate-slideUp">
        <div style={{ fontSize: '6rem', marginBottom: 'var(--space-md)', opacity: 0.3 }}>🌌</div>
        <h1 className="heading-1" style={{ marginBottom: 'var(--space-md)' }}>
          <span className="text-gradient-gold">404</span>
        </h1>
        <p style={{
          color: 'var(--text-secondary)',
          fontSize: '1.125rem',
          marginBottom: 'var(--space-xl)',
        }}>
          Lost in space? This page doesn't exist.
        </p>
        <Link to="/dashboard" className="btn btn-primary btn-lg">
          Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
