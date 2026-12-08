import { Navigate, Outlet } from 'react-router-dom';
import RouteErrorPage from './RouteErrorPage';
import { getSession, homePathFor, ROLES } from '../../services/authService';

export default function ProtectedRoute({ role }) {
  const session = getSession();

  if (!session) return <Navigate to="/login" replace />;
  if (role && session.role !== role) {
    if (role !== ROLES.OWNER || session.role !== ROLES.TENANT) {
      return <Navigate to={homePathFor(session.role)} replace />;
    }

    return (
      <RouteErrorPage
        statusCode="403"
        title="Akses Ditolak"
        description="Akun kamu tidak memiliki izin untuk mengakses halaman ini."
        to={homePathFor(session.role)}
      />
    );
  }
  return <Outlet />;
}
