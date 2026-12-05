import { Navigate, Outlet } from 'react-router-dom';
import { getSession, homePathFor } from '../../services/authService';

export default function ProtectedRoute({ role }) {
  const session = getSession();

  if (!session) return <Navigate to="/login" replace />;
  if (role && session.role !== role) {
    return <Navigate to={homePathFor(session.role)} replace />;
  }
  return <Outlet />;
}
