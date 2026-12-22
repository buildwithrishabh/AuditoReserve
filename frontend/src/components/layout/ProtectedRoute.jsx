import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LoadingScreen } from '../ui/Feedback';
import Button from '../ui/Button';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingScreen label="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    const fallbackPath = user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] text-[var(--status-cancelled-ink)]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Access restricted
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Your account role (<span className="font-medium capitalize text-[var(--ink-primary)]">{user?.role}</span>) does not have permission to view this section.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to={fallbackPath}>
            <Button variant="primary">Return to your workspace</Button>
          </Link>
          <Link to="/">
            <Button variant="secondary">Go home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
