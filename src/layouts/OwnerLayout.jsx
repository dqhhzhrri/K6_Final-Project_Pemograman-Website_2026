import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  RiEmotionHappyLine,
  RiLogoutBoxRLine,
  RiRefreshLine,
  RiShieldUserLine,
  RiUserLine,
} from '@remixicon/react';
import NotificationMenu from '../components/owner/NotificationMenu';
import { ROLES, getSession, logout } from '../services/authService';
import { resetAllDemoData } from '../services/demoSeedService';
import { clearAllDataCaches } from '../services/syncService';

function formatRoleLabel(role) {
  if (role === ROLES.OWNER) return 'Pemilik';
  if (role === ROLES.TENANT) return 'Penghuni';
  return 'Pemilik';
}

export default function OwnerLayout() {
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef(null);

  const session = getSession();
  const userName = session?.name || 'Bu Kos';
  const roleLabel = formatRoleLabel(session?.role);

  useEffect(() => {
    if (!profileOpen) return undefined;

    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }

    function handleEscape(e) {
      if (e.key === 'Escape') {
        setProfileOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileOpen]);

  function handleLogout() {
    logout();
    setProfileOpen(false);
    navigate('/login', { replace: true });
    queueMicrotask(() => clearAllDataCaches());
  }

  async function handleResetDemo() {
    await resetAllDemoData();
    setProfileOpen(false);
  }

  return (
    <div>
      <header className="owner-navbar">
        <div className="navbar-left">
          <NavLink to="/owner/dashboard" className="navbar-brand">
            KostKu
          </NavLink>
          <nav className="navbar-links">
            <NavLink
              to="/owner/dashboard"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/owner/keuangan"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Keuangan
            </NavLink>
            <NavLink
              to="/owner/verifikasi"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Verifikasi
            </NavLink>
            <NavLink
              to="/owner/komplain"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Komplain
            </NavLink>
          </nav>
        </div>

        <div className="navbar-right">
          <NotificationMenu />

          <div className="profile-menu-wrapper" ref={menuRef}>
            <button
              type="button"
              className={`icon-btn ${profileOpen ? 'active' : ''}`}
              aria-label="Profil Pemilik"
              aria-expanded={profileOpen}
              aria-haspopup="dialog"
              onClick={() => setProfileOpen((prev) => !prev)}
            >
              <RiUserLine size={22} color="rgba(34,37,42,1)" />
            </button>

            {profileOpen && (
              <div
                className="kost-card profile-popup"
                role="dialog"
                aria-label="Menu Profil Pengguna"
              >
                <div className="profile-popup-header">
                  <div className="profile-popup-avatar" aria-hidden="true">
                    <RiEmotionHappyLine size={24} />
                  </div>
                  <div>
                    <div className="profile-popup-welcome">Selamat datang</div>
                    <div className="profile-popup-name">{userName}</div>
                    {session?.email && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {session.email}
                      </div>
                    )}
                  </div>
                </div>

                <hr className="profile-popup-divider" />

                <div className="profile-popup-role-row">
                  <span className="profile-popup-role-label">
                    <RiShieldUserLine size={18} aria-hidden="true" />
                    Role
                  </span>
                  <span className="profile-popup-role-badge">{roleLabel}</span>
                </div>

                <div className="profile-popup-actions">
                  <button
                    type="button"
                    className="profile-reset-btn"
                    onClick={handleResetDemo}
                  >
                    <RiRefreshLine size={18} aria-hidden="true" />
                    Reset Data Demo
                  </button>

                  <button
                    type="button"
                    className="profile-logout-btn"
                    onClick={handleLogout}
                  >
                    <RiLogoutBoxRLine size={18} aria-hidden="true" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="owner-container">
        <Outlet />
      </main>
    </div>
  );
}
