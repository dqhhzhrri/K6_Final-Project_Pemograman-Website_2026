import { Link, Navigate, Outlet } from 'react-router-dom';
import { getSession, homePathFor, ROLES } from '../../services/authService';

export default function ProtectedRoute({ role }) {
  const session = getSession();

  if (!session) return <Navigate to="/login" replace />;
  if (role && session.role !== role) {
    if (role !== ROLES.OWNER || session.role !== ROLES.TENANT) {
      return <Navigate to={homePathFor(session.role)} replace />;
    }

    return (
      <main className="owner-container">
        <section
          className="kost-card"
          style={{
            maxWidth: '32rem',
            margin: '4rem auto',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <h1 className="page-title">403 - Akses Ditolak</h1>
          <p>Akun kamu tidak memiliki izin untuk mengakses halaman ini.</p>
          <Link
            to={homePathFor(session.role)}
            className="k-btn k-btn--primary"
          >
            Kembali ke Halaman Utama
          </Link>
        </section>
      </main>
    );
  }
  return <Outlet />;
}
