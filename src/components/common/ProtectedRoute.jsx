import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import RouteErrorPage from './RouteErrorPage';
import {
  ROLES,
  getSession,
  homePathFor,
  verifyAdminSession,
  verifyUserSession,
} from '../../services/authService';
import { syncDataForRole } from '../../services/syncService';

export default function ProtectedRoute({ role }) {
  const location = useLocation();
  const [guardState, setGuardState] = useState({ status: 'checking', user: null });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function verifyAccess() {
      setGuardState({ status: 'checking', user: null });

      // Khusus rute /owner/*: WAJIB verifikasi asinkron ke GET /api/auth/verify-admin (JWT + Admin Approval Key)
      if (role === ROLES.OWNER) {
        const result = await verifyAdminSession(controller.signal);
        if (!active || result.aborted) return;

        if (result.ok) {
          try {
            await syncDataForRole(ROLES.OWNER, controller.signal);
          } catch {
            // Biarkan halaman tetap render dengan data cache bila salah satu endpoint sementara gagal
          }
          if (!active) return;
          setGuardState({ status: 'authorized', user: getSession() });
        } else {
          // Stealth 404: anonim atau penghuni yang mengganti URL ke /owner/* tidak diberi tahu halaman admin ada
          setGuardState({ status: 'not_found', user: getSession() });
        }
        return;
      }

      // Rute /tenant/* (atau rute terproteksi lainnya): verifikasi asinkron ke GET /api/auth/me
      const result = await verifyUserSession(controller.signal);
      if (!active || result.aborted) return;

      if (!result.ok || !result.user) {
        setGuardState({ status: 'unauthenticated', user: null });
        return;
      }

      if (role && result.user.role !== role) {
        setGuardState({ status: 'wrong_role', user: result.user });
        return;
      }

      try {
        await syncDataForRole(result.user.role, controller.signal);
      } catch {
        // Biarkan halaman tetap render bila sinkronisasi parsial gagal
      }
      if (!active) return;
      setGuardState({ status: 'authorized', user: result.user });
    }

    verifyAccess();
    return () => {
      active = false;
      controller.abort();
    };
  }, [role, location.pathname]);

  if (guardState.status === 'checking') {
    return (
      <main className="session-loading-screen">
        <section className="kost-card session-loading-card" role="status" aria-live="polite">
          <div className="session-loader" aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <span
                key={index}
                className="session-loader-dot"
                style={{
                  '--dot-angle': `${index * 30}deg`,
                  '--dot-delay': `${index * -0.1}s`,
                }}
              />
            ))}
          </div>
          <p className="session-loading-title">KostKu</p>
          <p className="session-loading-message">Memverifikasi sesi akses...</p>
        </section>
      </main>
    );
  }

  if (guardState.status === 'not_found') {
    const fallbackPath =
      guardState.user && guardState.user.role === ROLES.TENANT
        ? homePathFor(ROLES.TENANT)
        : '/login';

    return (
      <RouteErrorPage
        statusCode="404"
        title="Halaman Tidak Ditemukan"
        description="Halaman yang kamu cari tidak tersedia atau alamatnya salah."
        to={fallbackPath}
      />
    );
  }

  if (guardState.status === 'unauthenticated') {
    return <Navigate to="/login" replace />;
  }

  if (guardState.status === 'wrong_role' && guardState.user) {
    return <Navigate to={homePathFor(guardState.user.role)} replace />;
  }

  return <Outlet />;
}
