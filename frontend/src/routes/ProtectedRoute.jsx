import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader, useToast } from '../design';
import { useAuth } from '../context/AuthContext';

/**
 * Guards nested routes. Anonymous users go to /login (with a return path);
 * authenticated users without one of `roles` are sent to /trips with a notice.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, ready, isRole } = useAuth();
  const location = useLocation();
  const toast = useToast();
  const forbidden = ready && !!user && roles && roles.length > 0 && !isRole(...roles);
  const notified = useRef(false);

  useEffect(() => {
    if (forbidden && !notified.current) {
      notified.current = true;
      toast.info('You do not have access to that page.');
    }
  }, [forbidden, toast]);

  if (!ready) return <Loader label="Checking session" />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (forbidden) return <Navigate to="/trips" replace />;
  return children || <Outlet />;
}
